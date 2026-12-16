import { z } from "zod";

import { uuidSchema } from "./primitives.js";

export const PAGINATION_DEFAULTS = {
  page: 1,
  limit: 20,
  maxLimit: 50,
} as const;

export const createApiSuccessSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.object({ data: dataSchema }).strict();

export type ApiSuccess<T> = {
  data: T;
};

export const createPaginatedResponseSchema = <T extends z.ZodType>(itemSchema: T) =>
  z
    .object({
      data: z.array(itemSchema),
      meta: paginationMetaSchema,
    })
    .strict();

export type PaginatedResponse<T> = {
  data: T[];
  meta: PaginationMeta;
};

export const apiErrorDetailSchema = z
  .object({
    field: z.string(),
    message: z.string(),
  })
  .strict();

export const apiErrorResponseSchema = z
  .object({
    error: z
      .object({
        code: z.string(),
        message: z.string(),
        details: z.array(apiErrorDetailSchema).optional(),
      })
      .strict(),
    requestId: uuidSchema,
  })
  .strict();

export const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.page),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(PAGINATION_DEFAULTS.maxLimit)
      .default(PAGINATION_DEFAULTS.limit),
  })
  .strict();

export const paginationMetaSchema = z
  .object({
    page: z.number().int().min(1),
    limit: z.number().int().min(1).max(PAGINATION_DEFAULTS.maxLimit),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  })
  .strict();

export type ApiErrorDetail = z.infer<typeof apiErrorDetailSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
export type PaginationQueryInput = z.input<typeof paginationQuerySchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type PaginationMeta = z.infer<typeof paginationMetaSchema>;
