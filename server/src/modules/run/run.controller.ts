import {
  createRunRequestSchema,
  idempotencyKeySchema,
  releaseParamsSchema,
  runParamsSchema,
  type RunResponse,
} from "@releaseproof/contracts";
import type { RequestHandler } from "express";

import { getAuthContext } from "../../types/auth.types.js";
import { parseResourceParams } from "../../utils/parseRequest.js";
import type { createRunService } from "./run.service.js";

export function createRunController(service: ReturnType<typeof createRunService>) {
  const create: RequestHandler = async (request, response, next) => {
    try {
      const { releaseId } = parseResourceParams(releaseParamsSchema, request.params);
      const idempotencyKey = idempotencyKeySchema.parse(request.headers["idempotency-key"]);
      const { configuration } = createRunRequestSchema.parse(request.body);
      const result = await service.create(
        getAuthContext(request).userId,
        releaseId,
        idempotencyKey,
        configuration,
      );
      const body: RunResponse = { data: { run: service.toDto(result.run) } };
      response.status(result.httpStatus).json(body);
    } catch (error) {
      next(error);
    }
  };

  const get: RequestHandler = async (request, response, next) => {
    try {
      const { runId } = parseResourceParams(runParamsSchema, request.params);
      const run = await service.get(getAuthContext(request).userId, runId);
      const body: RunResponse = { data: { run: service.toDto(run) } };
      response.status(200).json(body);
    } catch (error) {
      next(error);
    }
  };

  return { create, get };
}
