import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { ApiClientError, axiosInstance } from "@/api/axios.js";
import { parseWithSchema } from "@/api/contract.js";
import { serviceResponseSchema } from "@releaseproof/contracts";

let server: Server;
let baseUrl = "";
let originalBaseUrl = "";
let originalProxy: typeof axiosInstance.defaults.proxy = undefined;
let originalAdapter: typeof axiosInstance.defaults.adapter = undefined;

beforeAll(async () => {
  originalBaseUrl = axiosInstance.defaults.baseURL ?? "";
  originalProxy = axiosInstance.defaults.proxy;
  originalAdapter = axiosInstance.defaults.adapter;
  server = createServer((request, response) => {
    if (request.method === "OPTIONS") {
      response.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      });
      response.end();
      return;
    }
    const status = request.url === "/forbidden" ? 403 : 401;
    response.writeHead(status, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    response.end(
      JSON.stringify({
        error: { code: "TEST_ERROR", message: "Controlled failure" },
        requestId: "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142",
      }),
    );
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string")
    throw new Error("Missing test server address");
  baseUrl = `http://127.0.0.1:${address.port}`;
  axiosInstance.defaults.baseURL = baseUrl;
  axiosInstance.defaults.proxy = false;
  axiosInstance.defaults.adapter = "http";
});

afterAll(async () => {
  axiosInstance.defaults.baseURL = originalBaseUrl;
  if (originalProxy === undefined) delete axiosInstance.defaults.proxy;
  else axiosInstance.defaults.proxy = originalProxy;
  if (originalAdapter === undefined) delete axiosInstance.defaults.adapter;
  else axiosInstance.defaults.adapter = originalAdapter;
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
});

describe("API response handling", () => {
  it("returns INVALID_SERVER_RESPONSE for schema mismatches", () => {
    expect(() => parseWithSchema(serviceResponseSchema, { data: {} })).toThrowError(
      expect.objectContaining({ code: "INVALID_SERVER_RESPONSE" }),
    );
  });

  it("emits unauthorized only for 401, not 403", async () => {
    const unauthorized = vi.fn();
    window.addEventListener("auth:unauthorized", unauthorized);
    await expect(axiosInstance.get("/protected")).rejects.toMatchObject({ code: "TEST_ERROR" });
    await expect(axiosInstance.get("/forbidden")).rejects.toMatchObject({ code: "TEST_ERROR" });
    expect(unauthorized).toHaveBeenCalledTimes(1);
    window.removeEventListener("auth:unauthorized", unauthorized);
  });

  it("preserves API error details and request ID", async () => {
    try {
      await axiosInstance.get("/protected");
      throw new Error("Expected request to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiClientError);
      expect((error as ApiClientError).requestId).toBe("e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142");
    }
  });
});
