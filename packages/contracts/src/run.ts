import { z } from "zod";

import { latestRunSummarySchema, runSummarySchema } from "./run-summary.js";

export { latestRunSummarySchema, runSummarySchema };
export type { LatestRunSummary, RunSummary } from "./run-summary.js";

import { createApiSuccessSchema } from "./api.js";
import { utf8ByteLength } from "./auth.js";
import {
  checkStatusSchema,
  configurationFindingReasonSchema,
  environmentSchema,
  nullableRunVerdictSchema,
  runStatusSchema,
} from "./domain.js";
import { isoDateTimeSchema, objectIdSchema, uuidSchema } from "./primitives.js";
import { releaseTargetSchema, requiredConfigKeysSchema } from "./release.js";

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ]),
);

export const SENSITIVE_CONFIGURATION_MESSAGE =
  "Configuration contains sensitive or dangerous keys.";
const dangerousSegments = new Set(["__proto__", "prototype", "constructor"]);
const sensitivePattern = /password|secret|token|apikey|privatekey|credential|connectionstring/;

interface ConfigurationInspection {
  depth: number;
  keys: number;
  sensitive: boolean;
}

function inspect(value: JsonValue, depth = 1): ConfigurationInspection {
  if (typeof value !== "object" || value === null) return { depth, keys: 0, sensitive: false };

  let maximumDepth = depth;
  let keys = 0;
  let sensitive = false;
  for (const [key, child] of Object.entries(value)) {
    keys += 1;
    if (
      dangerousSegments.has(key) ||
      sensitivePattern.test(key.toLowerCase().replace(/[^a-z]/g, ""))
    ) {
      sensitive = true;
    }
    const childResult = inspect(child, depth + 1);
    maximumDepth = Math.max(maximumDepth, childResult.depth);
    keys += childResult.keys;
    sensitive ||= childResult.sensitive;
  }
  return { depth: maximumDepth, keys, sensitive };
}

function rejectDangerousPrototypeKeys(value: unknown): unknown {
  if (typeof value === "object" && value !== null) {
    for (const key of dangerousSegments) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        throw new z.ZodError([
          { code: "custom", path: [], message: SENSITIVE_CONFIGURATION_MESSAGE },
        ]);
      }
    }
  }
  return value;
}

export const configurationStructureSchema = z.preprocess(
  rejectDangerousPrototypeKeys,
  z.record(z.string(), jsonValueSchema).superRefine((value, context) => {
    const result = inspect(value);
    if (utf8ByteLength(JSON.stringify(value)) > 16 * 1024) {
      context.addIssue({ code: "custom", message: "Configuration exceeds the 16 KB limit." });
    }
    if (result.depth > 8) {
      context.addIssue({
        code: "custom",
        message: "Configuration exceeds the maximum depth of 8.",
      });
    }
    if (result.keys > 200) {
      context.addIssue({
        code: "custom",
        message: "Configuration exceeds the maximum of 200 keys.",
      });
    }
  }),
);

export const configurationInputSchema = configurationStructureSchema.superRefine(
  (value, context) => {
    if (inspect(value).sensitive) {
      context.addIssue({ code: "custom", message: SENSITIVE_CONFIGURATION_MESSAGE });
    }
  },
);

export const createRunRequestSchema = z
  .object({
    configuration: configurationStructureSchema,
  })
  .strict();

export const idempotencyKeySchema = uuidSchema;
export const runParamsSchema = z.object({ runId: objectIdSchema }).strict();

export const releaseSnapshotSchema = z
  .object({
    releaseId: objectIdSchema,
    serviceId: objectIdSchema,
    version: z.string().min(1).max(50),
    environment: environmentSchema,
    target: releaseTargetSchema,
    requiredConfigKeys: requiredConfigKeysSchema,
  })
  .strict();

const resultBase = z
  .object({
    status: checkStatusSchema,
    code: z.string().min(1).max(64),
    message: z.string().max(300),
    durationMs: z.number().int().nonnegative(),
  })
  .strict();

export const healthCheckResultSchema = resultBase.extend({
  type: z.literal("health"),
  http: z
    .object({
      expectedStatus: z.number().int().min(200).max(399),
      actualStatus: z.number().int().nullable(),
    })
    .strict(),
});

export const versionCheckResultSchema = resultBase.extend({
  type: z.literal("version"),
  version: z
    .object({
      field: z.string().min(1).max(64),
      expected: z.string().min(1).max(50),
      actual: z.string().max(128).nullable(),
    })
    .strict(),
});

export const configurationCheckResultSchema = resultBase.extend({
  type: z.literal("configuration"),
  configuration: z
    .object({
      requiredKeys: requiredConfigKeysSchema,
      findings: z.array(
        z
          .object({
            key: z.string().max(128),
            reason: configurationFindingReasonSchema,
          })
          .strict(),
      ),
    })
    .strict(),
});

export const checkResultSchema = z.discriminatedUnion("type", [
  healthCheckResultSchema,
  versionCheckResultSchema,
  configurationCheckResultSchema,
]);

export const runDtoSchema = z
  .object({
    id: objectIdSchema,
    release: objectIdSchema,
    status: runStatusSchema,
    verdict: nullableRunVerdictSchema,
    releaseSnapshot: releaseSnapshotSchema,
    checks: z.array(checkResultSchema).length(3),
    summary: runSummarySchema,
    startedAt: isoDateTimeSchema,
    completedAt: isoDateTimeSchema.nullable(),
    durationMs: z.number().int().nonnegative().nullable(),
  })
  .strict();

export const runResponseSchema = createApiSuccessSchema(z.object({ run: runDtoSchema }).strict());

export type ConfigurationInput = z.infer<typeof configurationInputSchema>;
export type CreateRunRequest = z.infer<typeof createRunRequestSchema>;
export type ReleaseSnapshot = z.infer<typeof releaseSnapshotSchema>;
export type HealthCheckResult = z.infer<typeof healthCheckResultSchema>;
export type VersionCheckResult = z.infer<typeof versionCheckResultSchema>;
export type ConfigurationCheckResult = z.infer<typeof configurationCheckResultSchema>;
export type CheckResult = z.infer<typeof checkResultSchema>;
export type RunDto = z.infer<typeof runDtoSchema>;
export type RunResponse = z.infer<typeof runResponseSchema>;
