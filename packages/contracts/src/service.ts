import { z } from "zod";

import {
  createApiSuccessSchema,
  createPaginatedResponseSchema,
  paginationQuerySchema,
} from "./api.js";
import { isoDateTimeSchema, objectIdSchema } from "./primitives.js";

export const serviceNameSchema = z.string().trim().min(1).max(80);
export const serviceDescriptionSchema = z.string().trim().max(300);

export const createServiceRequestSchema = z
  .object({
    name: serviceNameSchema,
    description: serviceDescriptionSchema.optional(),
  })
  .strict();

export const updateServiceRequestSchema = createServiceRequestSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required." });

export const serviceParamsSchema = z
  .object({
    serviceId: objectIdSchema,
  })
  .strict();

export const serviceListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).optional(),
  sort: z.enum(["name", "-name", "createdAt", "-createdAt"]).default("-createdAt"),
});

export const serviceDtoSchema = z
  .object({
    id: objectIdSchema,
    name: serviceNameSchema,
    description: serviceDescriptionSchema.optional(),
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .strict();

export const serviceResponseSchema = createApiSuccessSchema(
  z.object({ service: serviceDtoSchema }).strict(),
);
export const serviceListResponseSchema = createPaginatedResponseSchema(serviceDtoSchema);

export type CreateServiceRequest = z.infer<typeof createServiceRequestSchema>;
export type UpdateServiceRequest = z.infer<typeof updateServiceRequestSchema>;
export type ServiceParams = z.infer<typeof serviceParamsSchema>;
export type ServiceListQuery = z.infer<typeof serviceListQuerySchema>;
export type ServiceDto = z.infer<typeof serviceDtoSchema>;
export type ServiceResponse = z.infer<typeof serviceResponseSchema>;
export type ServiceListResponse = z.infer<typeof serviceListResponseSchema>;
