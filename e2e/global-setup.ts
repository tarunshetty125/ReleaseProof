import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import { createConnection } from "node:net";
import { resolve } from "node:path";

import { MongoMemoryServer } from "mongodb-memory-server";
import { ZodError } from "zod";

import { loadEnvironment } from "../server/src/config/env.js";

const BACKEND_PORT = 5001;
const CLIENT_PORT = 5173;
const TARGET_PORT = 5000;

async function assertPortFree(port: number): Promise<void> {
  const inUse = await new Promise<boolean>((resolveCheck) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolveCheck(true);
    });
    socket.once("error", () => {
      resolveCheck(false);
    });
  });
  if (inUse) {
    throw new Error(
      `Port ${port} is already in use; stop the existing process before running E2E.`,
    );
  }
}

async function waitForHttpOk(
  url: string,
  timeoutMs: number,
  child?: ChildProcess,
  label?: string,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child !== undefined && child.exitCode !== null) {
      throw new Error(
        `${label ?? "Process"} exited before becoming ready (code ${child.exitCode}).`,
      );
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Wait for server startup.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 150));
  }
  throw new Error(`Timed out waiting for ${url}.`);
}

async function stopChild(child: ChildProcess | undefined, useProcessGroup: boolean): Promise<void> {
  if (child === undefined || child.exitCode !== null || child.pid === undefined) return;
  const targetPid = useProcessGroup ? -child.pid : child.pid;
  const exitPromise = new Promise<void>((resolveExit) => {
    child.once("exit", () => resolveExit());
  });
  try {
    process.kill(targetPid, "SIGTERM");
  } catch {
    return;
  }
  const timer = setTimeout(() => {
    if (child.exitCode === null) {
      try {
        process.kill(targetPid, "SIGKILL");
      } catch {
        // Ignore if already exited.
      }
    }
  }, 5_000);
  await exitPromise;
  clearTimeout(timer);
}

export default async function globalSetup() {
  let mongo: MongoMemoryServer | undefined;
  let targetServer: Server | undefined;
  let backend: ChildProcess | undefined;
  let frontend: ChildProcess | undefined;

  const cleanup = async () => {
    await stopChild(frontend, true);
    await stopChild(backend, false);
    if (targetServer?.listening) {
      await new Promise<void>((resolveClose, rejectClose) => {
        targetServer?.close((error) => {
          if (error) rejectClose(error);
          else resolveClose();
        });
      });
    }
    await mongo?.stop();
  };

  try {
    await assertPortFree(TARGET_PORT);
    await assertPortFree(BACKEND_PORT);
    await assertPortFree(CLIENT_PORT);
    mongo = await MongoMemoryServer.create();
    const mongoUri = mongo.getUri("releaseproof_e2e");
    if (!mongoUri.startsWith("mongodb://127.0.0.1:")) {
      throw new Error("E2E database URI must point to an isolated local MongoMemoryServer.");
    }
    process.env.MONGODB_URI = mongoUri;

    const e2eEnvironment: NodeJS.ProcessEnv = {
      ...process.env,
      NODE_ENV: "test",
      MONGODB_URI: mongoUri,
      APP_ORIGIN: `http://127.0.0.1:${CLIENT_PORT}`,
      JWT_SECRET: "playwright-test-secret-with-at-least-32-bytes",
      DEMO_TARGETS_ENABLED: "true",
      DEMO_TARGET_BASE_URL: `http://localhost:${TARGET_PORT}/internal/demo-targets`,
      ALLOWED_PUBLIC_TARGET_BASE_URLS: "",
      TRUST_PROXY_HOPS: "0",
      LOG_LEVEL: "error",
      PORT: String(BACKEND_PORT),
      API_PROXY_TARGET: `http://127.0.0.1:${BACKEND_PORT}`,
      VITE_DEMO_TARGET_BASE_URL: `http://localhost:${TARGET_PORT}/internal/demo-targets`,
    };

    try {
      loadEnvironment(e2eEnvironment);
    } catch (error) {
      console.error(
        "E2E_CONFIG_ISSUES",
        error instanceof ZodError
          ? error.issues.map((issue) => ({
              path: issue.path,
              code: issue.code,
              message: issue.message,
            }))
          : { name: error instanceof Error ? error.name : "UnknownError" },
      );
      throw error;
    }

    targetServer = createServer((request, response) => {
      const match = request.url?.match(
        /^\/internal\/demo-targets\/(healthy|wrong-version|unhealthy)\/(health|version)$/,
      );
      if (match === null || match === undefined) {
        response.writeHead(404, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ error: "not found" }));
        return;
      }
      const [, scenario, operation] = match;
      response.setHeader("Content-Type", "application/json");
      if (operation === "health") {
        response.statusCode = scenario === "unhealthy" ? 503 : 200;
        response.end(JSON.stringify({ status: scenario === "unhealthy" ? "down" : "ok" }));
      } else {
        response.end(JSON.stringify({ version: scenario === "wrong-version" ? "1.3.0" : "1.4.0" }));
      }
    });
    await new Promise<void>((resolveListen, rejectListen) => {
      targetServer?.once("error", rejectListen);
      targetServer?.listen(TARGET_PORT, () => resolveListen());
    });

    const rootDir = resolve(process.cwd());
    backend = spawn(process.execPath, ["--enable-source-maps", "server/dist/server.js"], {
      cwd: rootDir,
      env: e2eEnvironment,
      stdio: ["ignore", "pipe", "pipe"],
    });
    backend.stderr?.on("data", (chunk: Buffer) => process.stderr.write(chunk));
    backend.stdout?.on("data", (chunk: Buffer) => process.stdout.write(chunk));
    await waitForHttpOk(
      `http://127.0.0.1:${BACKEND_PORT}/api/health`,
      60_000,
      backend,
      "Backend server",
    );

    frontend = spawn(
      "npm",
      [
        "run",
        "dev",
        "--workspace",
        "@releaseproof/client",
        "--",
        "--host",
        "127.0.0.1",
        "--port",
        String(CLIENT_PORT),
        "--strictPort",
      ],
      {
        cwd: rootDir,
        env: e2eEnvironment,
        detached: true,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    frontend.stderr?.on("data", (chunk: Buffer) => process.stderr.write(chunk));
    await waitForHttpOk(`http://127.0.0.1:${CLIENT_PORT}`, 60_000, frontend, "Frontend dev server");

    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
