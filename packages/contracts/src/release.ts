import { z } from "zod";

import {
  createApiSuccessSchema,
  createPaginatedResponseSchema,
  paginationQuerySchema,
} from "./api.js";
import { environmentSchema, verificationStatusSchema } from "./domain.js";
import { isoDateTimeSchema, objectIdSchema } from "./primitives.js";
import { latestRunSummarySchema } from "./run-summary.js";

const dangerousKeySegments = new Set(["__proto__", "prototype", "constructor"]);
const sensitiveKeyPattern = /password|secret|token|apikey|privatekey|credential|connectionstring/;

export const configurationKeySchema = z
  .string()
  .trim()
  .max(128)
  .regex(/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/)
  .refine(
    (value) => {
      const segments = value.split(".");
      return (
        !segments.some((segment) => dangerousKeySegments.has(segment)) &&
        !sensitiveKeyPattern.test(value.toLowerCase().replace(/[^a-z]/g, ""))
      );
    },
    { message: "Configuration keys must be safe, non-sensitive dotted paths." },
  );

export const requiredConfigKeysSchema = z
  .array(configurationKeySchema)
  .min(1)
  .max(20)
  .refine((keys) => new Set(keys).size === keys.length, {
    message: "Required configuration keys must be unique.",
  });

export const releaseVersionSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/);

export const releaseTargetSchema = z
  .object({
    baseUrl: z.string().max(2048),
    healthPath: z.string().min(1).default("/health"),
    expectedHealthStatus: z.number().int().min(200).max(399).default(200),
    versionPath: z.string().min(1).default("/version"),
    versionField: z.string().min(1).max(64).default("version"),
  })
  .strict();

export const createReleaseRequestSchema = z
  .object({
    serviceId: objectIdSchema,
    version: releaseVersionSchema,
    environment: environmentSchema,
    target: releaseTargetSchema,
    requiredConfigKeys: requiredConfigKeysSchema,
  })
  .strict();

export const updateReleaseRequestSchema = createReleaseRequestSchema
  .omit({ serviceId: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required." });

export const releaseParamsSchema = z
  .object({
    releaseId: objectIdSchema,
  })
  .strict();

export const releaseListQuerySchema = paginationQuerySchema.extend({
  serviceId: objectIdSchema.optional(),
  environment: environmentSchema.optional(),
  verificationStatus: verificationStatusSchema.optional(),
  search: z.string().trim().min(1).optional(),
  sort: z.enum(["createdAt", "-createdAt", "version", "-version"]).default("-createdAt"),
});

export const releaseServiceDtoSchema = z
  .object({
    id: objectIdSchema,
    name: z.string().min(1).max(80),
  })
  .strict();

export const releaseDtoSchema = z
  .object({
    id: objectIdSchema,
    service: releaseServiceDtoSchema,
    version: releaseVersionSchema,
    environment: environmentSchema,
    target: releaseTargetSchema,
    requiredConfigKeys: requiredConfigKeysSchema,
    verificationStatus: verificationStatusSchema,
    latestRun: latestRunSummarySchema.nullable(),
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .strict()
  .superRefine((release, context) => {
    if (release.verificationStatus === "unverified" && release.latestRun !== null) {
      context.addIssue({
        code: "custom",
        message: "Unverified releases cannot have a latest run.",
      });
    }
    if (release.verificationStatus !== "unverified" && release.latestRun === null) {
      context.addIssue({
        code: "custom",
        message: "A verification status requires a latest run summary.",
      });
    }
  });

export const releaseResponseSchema = createApiSuccessSchema(
  z.object({ release: releaseDtoSchema }).strict(),
);
export const releaseListResponseSchema = createPaginatedResponseSchema(releaseDtoSchema);

export type ReleaseTarget = z.infer<typeof releaseTargetSchema>;
export type CreateReleaseRequest = z.infer<typeof createReleaseRequestSchema>;
export type UpdateReleaseRequest = z.infer<typeof updateReleaseRequestSchema>;
export type ReleaseParams = z.infer<typeof releaseParamsSchema>;
export type ReleaseListQuery = z.infer<typeof releaseListQuerySchema>;
export type ReleaseServiceDto = z.infer<typeof releaseServiceDtoSchema>;
export type ReleaseDto = z.infer<typeof releaseDtoSchema>;
export type ReleaseResponse = z.infer<typeof releaseResponseSchema>;
export type ReleaseListResponse = z.infer<typeof releaseListResponseSchema>;
