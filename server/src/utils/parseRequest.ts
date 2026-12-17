import { ZodError, type z } from "zod";

import { ApiError } from "./ApiError.js";

export function parseResourceParams<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  try {
    return schema.parse(input);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ApiError(400, "INVALID_RESOURCE_ID", "Invalid resource identifier.");
    }
    throw error;
  }
}
