import { z } from "zod";

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const isoDateTimeSchema = z.iso.datetime();

export const emailSchema = z.string().trim().max(254).pipe(z.email());

export const uuidSchema = z.uuid();

export type ObjectIdString = z.infer<typeof objectIdSchema>;
export type IsoDateTimeString = z.infer<typeof isoDateTimeSchema>;
export type EmailString = z.infer<typeof emailSchema>;
export type UuidString = z.infer<typeof uuidSchema>;
