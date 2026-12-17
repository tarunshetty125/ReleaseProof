import type { ApiErrorDetail, ApiErrorResponse } from "@releaseproof/contracts";
import type { ErrorRequestHandler } from "express";
import mongoose, { MongooseError } from "mongoose";
import type { Logger } from "pino";
import { ZodError } from "zod";

import { ApiError } from "../utils/ApiError.js";
import { getRequestId } from "../utils/requestId.js";

interface NormalizedError {
  statusCode: number;
  code: string;
  message: string;
  details?: ApiErrorDetail[];
}

function hasErrorType(error: unknown, type: string): boolean {
  return typeof error === "object" && error !== null && "type" in error && error.type === type;
}

function normalizeError(error: unknown): NormalizedError {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      message: error.message,
      ...(error.details === undefined ? {} : { details: error.details }),
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 422,
      code: "VALIDATION_ERROR",
      message: "One or more fields are invalid.",
      details: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    };
  }

  if (hasErrorType(error, "entity.parse.failed")) {
    return {
      statusCode: 400,
      code: "MALFORMED_JSON",
      message: "Request body contains malformed JSON.",
    };
  }

  if (hasErrorType(error, "entity.too.large")) {
    return { statusCode: 413, code: "PAYLOAD_TOO_LARGE", message: "Request body is too large." };
  }

  if (error instanceof MongooseError || error instanceof mongoose.mongo.MongoError) {
    return { statusCode: 503, code: "DATABASE_UNAVAILABLE", message: "Database is unavailable." };
  }

  return { statusCode: 500, code: "INTERNAL_ERROR", message: "An unexpected error occurred." };
}

export function createErrorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, request, response, _next) => {
    void _next;
    const normalized = normalizeError(error);
    const requestId = getRequestId(request);

    logger[normalized.statusCode >= 500 ? "error" : "warn"]({
      requestId,
      statusCode: normalized.statusCode,
      code: normalized.code,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });

    const body: ApiErrorResponse = {
      error: {
        code: normalized.code,
        message: normalized.message,
        ...(normalized.details === undefined ? {} : { details: normalized.details }),
      },
      requestId,
    };

    if (!response.headersSent) response.status(normalized.statusCode).json(body);
  };
}
