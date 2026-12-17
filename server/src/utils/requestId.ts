import type { Request } from "express";

export function getRequestId(request: Request): string {
  return String(request.id);
}
