import { describe, expect, it } from "vitest";

import {
  authResponseSchema,
  loginRequestSchema,
  passwordSchema,
  registerRequestSchema,
  utf8ByteLength,
} from "../src/auth.js";

const validUser = {
  id: "665000000000000000000001",
  name: "Demo User",
  email: "demo@releaseproof.local",
};

describe("passwordSchema", () => {
  it.each([
    ["a".repeat(11), 11, false],
    ["a".repeat(12), 12, true],
    ["a".repeat(72), 72, true],
    ["a".repeat(73), 73, false],
    ["🔐".repeat(3), 12, true],
    ["🔐".repeat(18), 72, true],
    [`${"🔐".repeat(18)}a`, 73, false],
    ["密密密密", 12, true],
  ])("validates UTF-8 byte length %j", (password, bytes, valid) => {
    expect(utf8ByteLength(password)).toBe(bytes);
    expect(passwordSchema.safeParse(password).success).toBe(valid);
  });

  it("does not trim or normalize passwords", () => {
    const password = "  password123  ";
    expect(passwordSchema.parse(password)).toBe(password);
  });
});

describe("authentication request schemas", () => {
  it("parses and trims registration identity fields", () => {
    expect(
      registerRequestSchema.parse({
        name: "  Demo User  ",
        email: "  demo@releaseproof.local  ",
        password: "StrongDemoPass123",
      }),
    ).toEqual({
      name: "Demo User",
      email: "demo@releaseproof.local",
      password: "StrongDemoPass123",
    });
  });

  it("rejects malformed registration and unknown fields", () => {
    expect(
      registerRequestSchema.safeParse({ name: "", email: "bad", password: "short" }).success,
    ).toBe(false);
    expect(
      registerRequestSchema.safeParse({
        name: "Demo",
        email: "demo@releaseproof.local",
        password: "StrongDemoPass123",
        role: "admin",
      }).success,
    ).toBe(false);
  });

  it("validates login input", () => {
    expect(
      loginRequestSchema.parse({ email: "demo@releaseproof.local", password: "StrongDemoPass123" }),
    ).toEqual({ email: "demo@releaseproof.local", password: "StrongDemoPass123" });
    expect(
      loginRequestSchema.safeParse({ email: "demo@releaseproof.local", password: "short" }).success,
    ).toBe(false);
  });
});

describe("authResponseSchema", () => {
  it("accepts the exact public response", () => {
    expect(authResponseSchema.parse({ data: { user: validUser } })).toEqual({
      data: { user: validUser },
    });
  });

  it("rejects password hashes and unknown response fields", () => {
    expect(
      authResponseSchema.safeParse({
        data: { user: { ...validUser, passwordHash: "secret-hash" } },
      }).success,
    ).toBe(false);
    expect(authResponseSchema.safeParse({ data: { user: validUser }, token: "jwt" }).success).toBe(
      false,
    );
  });
});
