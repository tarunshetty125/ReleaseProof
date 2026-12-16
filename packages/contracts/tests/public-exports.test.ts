import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  createApiSuccessSchema,
  environmentSchema,
  isoDateTimeSchema,
  objectIdSchema,
  paginationMetaSchema,
  runVerdictSchema,
} from "../src/index.js";

describe("public contract exports", () => {
  it("exports usable primitive and domain schemas", () => {
    expect(objectIdSchema.parse("665000000000000000000001")).toBe("665000000000000000000001");
    expect(isoDateTimeSchema.parse("2026-12-17T08:00:00.000Z")).toBe("2026-12-17T08:00:00.000Z");
    expect(environmentSchema.parse("staging")).toBe("staging");
    expect(runVerdictSchema.safeParse("unknown")).toMatchObject({ success: false });
  });

  it("exports usable API and pagination schemas", () => {
    const successSchema = createApiSuccessSchema(z.string());
    expect(successSchema.parse({ data: "ok" })).toEqual({ data: "ok" });
    expect(
      paginationMetaSchema.parse({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrevious: false,
      }).total,
    ).toBe(0);
  });
});
