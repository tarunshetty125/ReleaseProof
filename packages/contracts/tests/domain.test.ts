import { describe, expect, it } from "vitest";

import {
  CHECK_STATUSES,
  CHECK_TYPES,
  CONFIGURATION_FINDING_REASONS,
  ENVIRONMENTS,
  RUN_STATUSES,
  RUN_VERDICTS,
  VERIFICATION_STATUSES,
  checkStatusSchema,
  checkTypeSchema,
  configurationFindingReasonSchema,
  environmentSchema,
  nullableRunVerdictSchema,
  runStatusSchema,
  runVerdictSchema,
  verificationStatusSchema,
} from "../src/domain.js";

describe("domain status schemas", () => {
  it("accepts every environment", () => {
    for (const value of ENVIRONMENTS) expect(environmentSchema.parse(value)).toBe(value);
  });

  it("accepts every run status", () => {
    for (const value of RUN_STATUSES) expect(runStatusSchema.parse(value)).toBe(value);
  });

  it("accepts every run verdict", () => {
    for (const value of RUN_VERDICTS) expect(runVerdictSchema.parse(value)).toBe(value);
  });

  it("accepts every verification status", () => {
    for (const value of VERIFICATION_STATUSES)
      expect(verificationStatusSchema.parse(value)).toBe(value);
  });

  it("accepts every check type and status", () => {
    for (const value of CHECK_TYPES) expect(checkTypeSchema.parse(value)).toBe(value);
    for (const value of CHECK_STATUSES) expect(checkStatusSchema.parse(value)).toBe(value);
  });

  it("accepts every configuration finding reason", () => {
    for (const value of CONFIGURATION_FINDING_REASONS) {
      expect(configurationFindingReasonSchema.parse(value)).toBe(value);
    }
  });

  it.each([
    environmentSchema,
    runStatusSchema,
    runVerdictSchema,
    verificationStatusSchema,
    checkTypeSchema,
    checkStatusSchema,
    configurationFindingReasonSchema,
  ])("rejects unknown, malformed, and incorrectly cased values", (schema) => {
    for (const value of ["warning", "RUNNING", "", null, undefined, 1, {}]) {
      expect(schema.safeParse(value).success).toBe(false);
    }
  });
});

describe("nullableRunVerdictSchema", () => {
  it("accepts null and valid verdicts", () => {
    expect(nullableRunVerdictSchema.parse(null)).toBeNull();
    expect(nullableRunVerdictSchema.parse("passed")).toBe("passed");
  });

  it("distinguishes nullable from optional and invalid values", () => {
    expect(nullableRunVerdictSchema.safeParse(undefined).success).toBe(false);
    expect(nullableRunVerdictSchema.safeParse("unverified").success).toBe(false);
  });
});
