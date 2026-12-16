import { describe, expect, it } from "vitest";

import { emailSchema, isoDateTimeSchema, objectIdSchema, uuidSchema } from "../src/primitives.js";

describe("objectIdSchema", () => {
  it("accepts lowercase and uppercase 24-character hexadecimal IDs", () => {
    expect(objectIdSchema.parse("665000000000000000000001")).toBe("665000000000000000000001");
    expect(objectIdSchema.parse("66500000000000000000000A")).toBe("66500000000000000000000A");
  });

  it.each(["66500000000000000000000", "66500000000000000000000G", "", null, undefined, 42])(
    "rejects invalid ObjectId input %j",
    (value) => {
      expect(objectIdSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe("isoDateTimeSchema", () => {
  it("accepts a UTC ISO-8601 timestamp", () => {
    expect(isoDateTimeSchema.parse("2026-12-17T08:00:00.000Z")).toBe("2026-12-17T08:00:00.000Z");
  });

  it.each([
    "2026-12-17",
    "2026-12-17T08:00:00+05:30",
    "not-a-date",
    null,
    new Date("2026-12-17T08:00:00.000Z"),
  ])("rejects non-UTC or non-string input %j", (value) => {
    expect(isoDateTimeSchema.safeParse(value).success).toBe(false);
  });
});

describe("emailSchema", () => {
  it("trims and accepts a valid email", () => {
    expect(emailSchema.parse("  demo@releaseproof.local  ")).toBe("demo@releaseproof.local");
  });

  it("accepts an email at the 254-character boundary", () => {
    const email = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(57)}.com`;
    expect(email).toHaveLength(254);
    expect(emailSchema.parse(email)).toBe(email);
  });

  it("rejects an email above the maximum length and malformed input", () => {
    const tooLong = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(58)}.com`;
    expect(tooLong).toHaveLength(255);
    expect(emailSchema.safeParse(tooLong).success).toBe(false);
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
    expect(emailSchema.safeParse(null).success).toBe(false);
  });
});

describe("uuidSchema", () => {
  it("accepts a canonical UUID", () => {
    expect(uuidSchema.parse("e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142")).toBe(
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142",
    );
  });

  it.each([
    "{e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142}",
    "e6f1c0e52c0b4c3a8ba4a853eb151142",
    "not-a-uuid",
    null,
    undefined,
  ])("rejects invalid UUID input %j", (value) => {
    expect(uuidSchema.safeParse(value).success).toBe(false);
  });
});
