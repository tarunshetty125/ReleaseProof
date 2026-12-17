import { describe, expect, it } from "vitest";

import { isDemoIp, isPublicIp, parseIpLiteral } from "../../src/modules/target/target.ip.js";

function publicResult(value: string): boolean {
  const parsed = parseIpLiteral(value);
  return parsed !== null && isPublicIp(parsed);
}

describe("IP literal classification", () => {
  it.each([
    "0.0.0.0",
    "10.0.0.1",
    "100.64.0.1",
    "127.0.0.1",
    "169.254.169.254",
    "172.16.0.1",
    "192.0.0.1",
    "192.0.2.1",
    "192.88.99.1",
    "192.168.1.1",
    "198.18.0.1",
    "198.51.100.1",
    "203.0.113.1",
    "224.0.0.1",
    "240.0.0.1",
  ])("rejects prohibited IPv4 %s", (value) => {
    expect(publicResult(value)).toBe(false);
  });

  it.each(["8.8.8.8", "1.1.1.1", "203.0.114.1"])("allows public IPv4 %s", (value) => {
    expect(publicResult(value)).toBe(true);
  });

  it.each([
    "::",
    "::1",
    "fc00::1",
    "fe80::1",
    "ff02::1",
    "2001:db8::1",
    "100::1",
    "::ffff:127.0.0.1",
    "::127.0.0.1",
    "64:ff9b::808:808",
    "2002::1",
    "2001::1",
  ])("rejects prohibited IPv6 %s", (value) => {
    expect(publicResult(value)).toBe(false);
  });

  it("allows a public IPv6 address", () => {
    expect(publicResult("2001:4860:4860::8888")).toBe(true);
  });

  it("rejects zone identifiers and malformed input", () => {
    expect(parseIpLiteral("fe80::1%eth0")).toBeNull();
    expect(parseIpLiteral("not-an-ip")).toBeNull();
  });

  it("allows only loopback and RFC1918 addresses for the demo exception", () => {
    for (const value of ["127.0.0.1", "10.0.0.2", "172.16.0.2", "192.168.1.2", "::1"]) {
      const parsed = parseIpLiteral(value);
      expect(parsed !== null && isDemoIp(parsed)).toBe(true);
    }
    const prohibited = parseIpLiteral("169.254.169.254");
    expect(prohibited !== null && isDemoIp(prohibited)).toBe(false);
  });
});
