import { describe, expect, it, vi } from "vitest";

import { resolveTargetAddress } from "../../src/modules/target/target.dns.js";
import { parseTargetBaseUrl } from "../../src/modules/target/target.url.js";

describe("target DNS resolution", () => {
  it("validates every public answer and pins the first approved address", async () => {
    const resolver = { resolve: vi.fn(async () => ["8.8.8.8", "2001:4860:4860::8888"]) };
    const target = parseTargetBaseUrl("https://api.example.com", "public");
    const resolved = await resolveTargetAddress(target, resolver);
    expect(resolved.address).toBe("8.8.8.8");
    expect(resolved.family).toBe(4);
    expect(resolver.resolve).toHaveBeenCalledTimes(1);
    expect(resolver.resolve).toHaveBeenCalledWith("api.example.com");
  });

  it("rejects mixed public/private answers instead of selecting the public answer", async () => {
    const resolver = { resolve: vi.fn(async () => ["8.8.8.8", "127.0.0.1"]) };
    await expect(
      resolveTargetAddress(parseTargetBaseUrl("https://api.example.com", "public"), resolver),
    ).rejects.toThrow();
  });

  it("rejects empty, malformed, and failed resolver results", async () => {
    const target = parseTargetBaseUrl("https://api.example.com", "public");
    await expect(resolveTargetAddress(target, { resolve: async () => [] })).rejects.toThrow();
    await expect(
      resolveTargetAddress(target, { resolve: async () => ["not-an-ip"] }),
    ).rejects.toThrow();
    await expect(
      resolveTargetAddress(target, {
        resolve: async () => {
          throw new Error("controlled resolver failure");
        },
      }),
    ).rejects.toThrow();
  });

  it("skips DNS for a validated public IP literal", async () => {
    const resolver = { resolve: vi.fn(async () => ["127.0.0.1"]) };
    const resolved = await resolveTargetAddress(
      parseTargetBaseUrl("https://8.8.8.8", "public"),
      resolver,
    );
    expect(resolved.address).toBe("8.8.8.8");
    expect(resolver.resolve).not.toHaveBeenCalled();
  });

  it("allows only demo-safe loopback answers for the internal host", async () => {
    const target = parseTargetBaseUrl("http://localhost:5000/internal/demo-targets", "demo");
    const resolved = await resolveTargetAddress(target, {
      resolve: async () => ["127.0.0.1", "::1"],
    });
    expect(resolved.address).toBe("127.0.0.1");
    await expect(
      resolveTargetAddress(target, { resolve: async () => ["169.254.169.254"] }),
    ).rejects.toThrow();
  });
});
