import { createServer, type Server } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { executeTargetRequest } from "../../src/modules/target/target.http.js";
import type { TargetBase } from "../../src/modules/target/target.types.js";
import { createTlsFixture, type TlsFixture } from "../helpers/httpsFixture.js";

let fixture: TlsFixture;
let server: Server;
let port: number;
let requests: string[] = [];
let remoteAddress = "";
let sni = "";

beforeAll(async () => {
  fixture = createTlsFixture();
});

afterAll(async () => {
  fixture.cleanup();
});

function target(path = "/health", overrides: Partial<TargetBase> = {}): TargetBase {
  return {
    kind: "demo",
    origin: `https://localhost:${port}`,
    basePath: path,
    hostname: "localhost",
    protocol: "https:",
    port,
    hostHeader: `localhost:${port}`,
    ...overrides,
  };
}

async function startHttps(cert = fixture.serverCert, key = fixture.serverKey): Promise<void> {
  requests = [];
  server = createHttpsServer({ cert, key }, (request, response) => {
    requests.push(request.url ?? "");
    remoteAddress = request.socket.remoteAddress ?? "";
    response.setHeader("Content-Type", "application/json");
    switch (request.url) {
      case "/health":
        response.end(JSON.stringify({ ok: true }));
        break;
      case "/headers":
        response.end(
          JSON.stringify({
            authorization: request.headers.authorization ?? null,
            cookie: request.headers.cookie ?? null,
            injected: request.headers["x-injected"] ?? null,
          }),
        );
        break;
      case "/redirect":
        response.writeHead(302, { Location: "/health" });
        response.end();
        break;
      case "/slow":
        setTimeout(() => response.end(JSON.stringify({ ok: true })), 200);
        break;
      case "/large":
        response.end(Buffer.alloc(65_537, "x"));
        break;
      case "/gzip":
        response.setHeader("Content-Encoding", "gzip");
        response.end(gzipSync(Buffer.alloc(100_000, "x")));
        break;
      case "/error":
        response.writeHead(500);
        response.end(JSON.stringify({ error: true }));
        break;
      default:
        response.writeHead(404);
        response.end();
    }
  });
  server.on("secureConnection", (socket) => {
    sni = socket.servername;
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string")
    throw new Error("Missing test server address");
  port = address.port;
}

async function stopServer(): Promise<void> {
  if (server.listening) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
}

function call(
  path = "/health",
  options: {
    timeoutMs?: number;
    ca?: string;
    resolver?: { resolve: () => Promise<readonly string[]> };
    allowRedirectResponse?: boolean;
  } = {},
) {
  return executeTargetRequest(target(path), {
    ca: fixture.caCert,
    resolver: options.resolver ?? { resolve: async () => ["127.0.0.1"] },
    ...(options.timeoutMs === undefined ? {} : { timeoutMs: options.timeoutMs }),
    ...(options.ca === undefined ? {} : { ca: options.ca }),
    ...(options.allowRedirectResponse === undefined
      ? {}
      : { allowRedirectResponse: options.allowRedirectResponse }),
  });
}

describe("outbound HTTPS transport", () => {
  it("pins the validated IP and preserves original TLS hostname/SNI", async () => {
    await startHttps();
    try {
      const response = await call();
      expect(response.statusCode).toBe(200);
      expect(response.body.toString()).toBe('{"ok":true}');
      expect(remoteAddress).toBe("127.0.0.1");
      expect(sni).toBe("localhost");
    } finally {
      await stopServer();
    }
  });

  it("rejects an untrusted certificate and a hostname mismatch", async () => {
    await startHttps(fixture.untrustedCert, fixture.untrustedKey);
    await expect(call()).rejects.toMatchObject({ code: "TARGET_TLS_FAILED" });
    await stopServer();

    await startHttps(fixture.wrongHostCert, fixture.wrongHostKey);
    await expect(call()).rejects.toMatchObject({ code: "TARGET_TLS_FAILED" });
    await stopServer();
  });

  it("rejects redirects without following them and never retries", async () => {
    await startHttps();
    try {
      await expect(call("/redirect")).rejects.toMatchObject({ code: "TARGET_REDIRECT" });
      expect(requests).toEqual(["/redirect"]);
      await expect(call("/error")).resolves.toMatchObject({ statusCode: 500 });
      expect(requests).toEqual(["/redirect", "/error"]);
    } finally {
      await stopServer();
    }
  });

  it("allows a configured 3xx response without contacting its destination", async () => {
    await startHttps();
    try {
      const response = await call("/redirect", { allowRedirectResponse: true });
      expect(response.statusCode).toBe(302);
      expect(requests).toEqual(["/redirect"]);
    } finally {
      await stopServer();
    }
  });

  it("uses fixed headers without forwarding credentials or cookies", async () => {
    await startHttps();
    try {
      const response = await call("/headers");
      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body.toString())).toMatchObject({
        authorization: null,
        cookie: null,
        injected: null,
      });
    } finally {
      await stopServer();
    }
  });

  it("enforces the total deadline including DNS", async () => {
    await expect(
      executeTargetRequest(target(), {
        resolver: { resolve: () => new Promise<readonly string[]>(() => undefined) },
        timeoutMs: 25,
      }),
    ).rejects.toMatchObject({ code: "TARGET_TIMEOUT" });
  });

  it("enforces response and decompressed-body limits and aborts connections", async () => {
    await startHttps();
    try {
      await expect(call("/large")).rejects.toMatchObject({ code: "TARGET_RESPONSE_TOO_LARGE" });
      await expect(call("/gzip")).rejects.toMatchObject({ code: "TARGET_RESPONSE_TOO_LARGE" });
    } finally {
      await stopServer();
    }
  });

  it("does not perform a second DNS lookup during connection", async () => {
    await startHttps();
    const resolver = {
      resolve: vi
        .fn()
        .mockResolvedValueOnce(["127.0.0.1"])
        .mockResolvedValueOnce(["169.254.169.254"]),
    };
    try {
      const response = await call("/health", { resolver });
      expect(response.statusCode).toBe(200);
      expect(resolver.resolve).toHaveBeenCalledTimes(1);
    } finally {
      await stopServer();
    }
  });

  it("uses the exact internal HTTP exception without TLS", async () => {
    const demoServer = createServer((request, response) => {
      response.end(JSON.stringify({ ok: true }));
    });
    await new Promise<void>((resolve) => demoServer.listen(5000, "127.0.0.1", resolve));
    try {
      const response = await executeTargetRequest(
        {
          kind: "demo",
          origin: "http://localhost:5000/internal/demo-targets/healthy",
          basePath: "/internal/demo-targets/healthy/health",
          hostname: "localhost",
          protocol: "http:",
          port: 5000,
          hostHeader: "localhost:5000",
        },
        { resolver: { resolve: async () => ["127.0.0.1"] } },
      );
      expect(response.statusCode).toBe(200);
    } finally {
      await new Promise<void>((resolve, reject) => {
        demoServer.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }
  });
});
