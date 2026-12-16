import { describe, expect, it } from "vitest";

import {
  createServiceRequestSchema,
  serviceDtoSchema,
  serviceListQuerySchema,
  serviceParamsSchema,
  updateServiceRequestSchema,
} from "../src/index.js";

describe("service contracts", () => {
  it("parses creation input and trims identity fields", () => {
    expect(
      createServiceRequestSchema.parse({ name: "  Billing API  ", description: "  Billing  " }),
    ).toEqual({
      name: "Billing API",
      description: "Billing",
    });
  });

  it("rejects unknown fields and empty updates", () => {
    expect(
      createServiceRequestSchema.safeParse({ name: "Billing", owner: "other-user" }).success,
    ).toBe(false);
    expect(updateServiceRequestSchema.safeParse({}).success).toBe(false);
    expect(updateServiceRequestSchema.safeParse({ name: "Renamed", extra: true }).success).toBe(
      false,
    );
  });

  it("validates ObjectId parameters and list query behavior", () => {
    expect(serviceParamsSchema.parse({ serviceId: "665000000000000000000001" })).toEqual({
      serviceId: "665000000000000000000001",
    });
    expect(serviceParamsSchema.safeParse({ serviceId: "invalid" }).success).toBe(false);
    expect(serviceListQuerySchema.parse({})).toEqual({ page: 1, limit: 20, sort: "-createdAt" });
    expect(serviceListQuerySchema.parse({ page: "2", limit: "50", sort: "name" })).toEqual({
      page: 2,
      limit: 50,
      sort: "name",
    });
    expect(serviceListQuerySchema.safeParse({ limit: 51 }).success).toBe(false);
    expect(serviceListQuerySchema.safeParse({ page: 0 }).success).toBe(false);
    expect(serviceListQuerySchema.safeParse({ sort: "owner" }).success).toBe(false);
    expect(serviceListQuerySchema.safeParse({ unknown: true }).success).toBe(false);
  });

  it("distinguishes optional description from null and rejects persistence fields", () => {
    const base = {
      id: "665000000000000000000001",
      name: "Billing API",
      createdAt: "2026-12-17T08:00:00.000Z",
      updatedAt: "2026-12-17T08:00:00.000Z",
    };
    expect(serviceDtoSchema.parse(base)).toEqual(base);
    expect(serviceDtoSchema.safeParse({ ...base, description: null }).success).toBe(false);
    expect(serviceDtoSchema.safeParse({ ...base, owner: "hidden" }).success).toBe(false);
    expect(serviceDtoSchema.safeParse({ ...base, nameKey: "hidden" }).success).toBe(false);
  });
});
