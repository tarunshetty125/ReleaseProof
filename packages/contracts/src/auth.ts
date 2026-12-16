import { z } from "zod";

import { createApiSuccessSchema } from "./api.js";
import { emailSchema, objectIdSchema } from "./primitives.js";

export function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (codePoint === undefined) continue;
    bytes += codePoint <= 0x7f ? 1 : codePoint <= 0x7ff ? 2 : codePoint <= 0xffff ? 3 : 4;
  }
  return bytes;
}

export const userNameSchema = z.string().trim().min(1).max(80);

export const passwordSchema = z
  .string()
  .refine((value) => utf8ByteLength(value) >= 12, {
    message: "Password must contain at least 12 UTF-8 bytes.",
  })
  .refine((value) => utf8ByteLength(value) <= 72, {
    message: "Password must contain at most 72 UTF-8 bytes.",
  });

export const registerRequestSchema = z
  .object({
    name: userNameSchema,
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const loginRequestSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const userDtoSchema = z
  .object({
    id: objectIdSchema,
    name: z.string().min(1).max(80),
    email: z.email().max(254),
  })
  .strict();

export const authResponseSchema = createApiSuccessSchema(
  z
    .object({
      user: userDtoSchema,
    })
    .strict(),
);

export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type UserDto = z.infer<typeof userDtoSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
