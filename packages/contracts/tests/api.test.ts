import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  PAGINATION_DEFAULTS,
  apiErrorResponseSchema,
  createApiSuccessSchema,
  paginationMetaSchema,
  paginationQuerySchema,
} from "../src/api.js";

const requestId = "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142";

describe("API success envelope", () => {
  const schema = createApiSuccessSchema(z.object({ id: z.string() }).strict());

  it("parses typed data", () => {
    expect(schema.parse({ data: { id: "release-1" } })).toEqual({ data: { id: "release-1" } });
  });

  it("rejects missing data, unknown fields, and malformed nested data", () => {
    expect(schema.safeParse({}).success).toBe(false);
    expect(schema.safeParse({ data: { id: "release-1" }, extra: true }).success).toBe(false);
    expect(schema.safeParse({ data: { id: 1 } }).success).toBe(false);
    expect(schema.safeParse(null).success).toBe(false);
  });
});

describe("API error envelope", () => {
  it("accepts an error with and without optional details", () => {
    const error = { code: "VALIDATION_ERROR", message: "Invalid input." };
    expect(apiErrorResponseSchema.parse({ error, requestId })).toEqual({ error, requestId });

    const withDetails = {
      error: { ...error, details: [{ field: "page", message: "Must be at least 1." }] },
      requestId,
    };
    expect(apiErrorResponseSchema.parse(withDetails)).toEqual(withDetails);
  });

  it("distinguishes optional details from nullable details", () => {
    expect(
      apiErrorResponseSchema.safeParse({
        error: { code: "ERROR", message: "Failed.", details: null },
        requestId,
      }).success,
    ).toBe(false);
  });

  it("rejects malformed IDs, details, and unknown fields", () => {
    expect(
      apiErrorResponseSchema.safeParse({ error: { code: "E", message: "M" }, requestId: "bad" })
        .success,
    ).toBe(false);
    expect(
      apiErrorResponseSchema.safeParse({
        error: { code: "E", message: "M", details: [{ field: "x", message: "y", extra: true }] },
        requestId,
      }).success,
    ).toBe(false);
    expect(
      apiErrorResponseSchema.safeParse({
        error: { code: "E", message: "M" },
        requestId,
        extra: true,
      }).success,
    ).toBe(false);
  });
});

describe("paginationQuerySchema", () => {
  it("applies approved defaults", () => {
    expect(paginationQuerySchema.parse({})).toEqual({
      page: PAGINATION_DEFAULTS.page,
      limit: PAGINATION_DEFAULTS.limit,
    });
  });

  it("coerces numeric HTTP query values", () => {
    expect(paginationQuerySchema.parse({ page: "2", limit: "50" })).toEqual({ page: 2, limit: 50 });
  });

  it.each([
    { page: 0 },
    { page: -1 },
    { page: 1.5 },
    { page: "not-a-number" },
    { limit: 0 },
    { limit: 51 },
    { limit: 2.5 },
    { limit: null },
  ])("rejects invalid pagination input %j", (value) => {
    expect(paginationQuerySchema.safeParse(value).success).toBe(false);
  });
});

describe("paginationMetaSchema", () => {
  it("accepts empty and populated metadata", () => {
    expect(
      paginationMetaSchema.parse({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrevious: false,
      }),
    ).toEqual({ page: 1, limit: 20, total: 0, totalPages: 0, hasNext: false, hasPrevious: false });

    expect(
      paginationMetaSchema.safeParse({
        page: 2,
        limit: 50,
        total: 100,
        totalPages: 2,
        hasNext: false,
        hasPrevious: true,
      }).success,
    ).toBe(true);
  });

  it("rejects invalid boundaries, missing fields, and unknown fields", () => {
    const valid = {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrevious: false,
    };
    expect(paginationMetaSchema.safeParse({ ...valid, page: 0 }).success).toBe(false);
    expect(paginationMetaSchema.safeParse({ ...valid, limit: 51 }).success).toBe(false);
    expect(paginationMetaSchema.safeParse({ ...valid, total: -1 }).success).toBe(false);
    expect(paginationMetaSchema.safeParse({ ...valid, totalPages: 0.5 }).success).toBe(false);
    expect(paginationMetaSchema.safeParse({ ...valid, hasNext: "false" }).success).toBe(false);
    expect(paginationMetaSchema.safeParse({ ...valid, extra: true }).success).toBe(false);

    const missingField = Object.fromEntries(
      Object.entries(valid).filter(([key]) => key !== "hasPrevious"),
    );
    expect(paginationMetaSchema.safeParse(missingField).success).toBe(false);
  });
});
