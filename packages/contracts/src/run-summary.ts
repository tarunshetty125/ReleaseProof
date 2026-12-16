import { z } from "zod";

import { nullableRunVerdictSchema, runStatusSchema } from "./domain.js";
import { isoDateTimeSchema, objectIdSchema } from "./primitives.js";

export const runSummarySchema = z
  .object({
    total: z.literal(3),
    passed: z.number().int().min(0).max(3),
    failed: z.number().int().min(0).max(3),
    error: z.number().int().min(0).max(3),
    pending: z.number().int().min(0).max(3),
  })
  .strict();

export const latestRunSummarySchema = z
  .object({
    id: objectIdSchema,
    status: runStatusSchema,
    verdict: nullableRunVerdictSchema,
    startedAt: isoDateTimeSchema,
    completedAt: isoDateTimeSchema.nullable(),
    durationMs: z.number().int().nonnegative().nullable(),
    summary: runSummarySchema,
  })
  .strict();

export type RunSummary = z.infer<typeof runSummarySchema>;
export type LatestRunSummary = z.infer<typeof latestRunSummarySchema>;
