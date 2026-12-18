import type { z } from "zod";

import { ApiClientError } from "./axios.js";

export function requestConfig(signal?: AbortSignal): { signal?: AbortSignal } {
  return signal === undefined ? {} : { signal };
}

export function parseWithSchema<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiClientError(
      "INVALID_SERVER_RESPONSE",
      "The server returned an unexpected response.",
    );
  }
  return result.data;
}
