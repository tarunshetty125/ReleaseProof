import { z } from "zod";

export const ENVIRONMENTS = ["development", "staging", "production"] as const;
export const RUN_STATUSES = ["running", "completed"] as const;
export const RUN_VERDICTS = ["passed", "failed", "error"] as const;
export const VERIFICATION_STATUSES = [
  "unverified",
  "running",
  "passed",
  "failed",
  "error",
] as const;
export const CHECK_TYPES = ["health", "version", "configuration"] as const;
export const CHECK_STATUSES = ["pending", "passed", "failed", "error"] as const;
export const CONFIGURATION_FINDING_REASONS = [
  "missing",
  "empty",
  "placeholder",
  "invalid_type",
] as const;

export const environmentSchema = z.enum(ENVIRONMENTS);
export const runStatusSchema = z.enum(RUN_STATUSES);
export const runVerdictSchema = z.enum(RUN_VERDICTS);
export const nullableRunVerdictSchema = runVerdictSchema.nullable();
export const verificationStatusSchema = z.enum(VERIFICATION_STATUSES);
export const checkTypeSchema = z.enum(CHECK_TYPES);
export const checkStatusSchema = z.enum(CHECK_STATUSES);
export const configurationFindingReasonSchema = z.enum(CONFIGURATION_FINDING_REASONS);

export type Environment = z.infer<typeof environmentSchema>;
export type RunStatus = z.infer<typeof runStatusSchema>;
export type RunVerdict = z.infer<typeof runVerdictSchema>;
export type NullableRunVerdict = z.infer<typeof nullableRunVerdictSchema>;
export type VerificationStatus = z.infer<typeof verificationStatusSchema>;
export type CheckType = z.infer<typeof checkTypeSchema>;
export type CheckStatus = z.infer<typeof checkStatusSchema>;
export type ConfigurationFindingReason = z.infer<typeof configurationFindingReasonSchema>;
