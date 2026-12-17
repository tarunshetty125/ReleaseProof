import {
  createReleaseRequestSchema,
  releaseListQuerySchema,
  releaseParamsSchema,
  updateReleaseRequestSchema,
  type ReleaseListResponse,
  type ReleaseResponse,
} from "@releaseproof/contracts";
import type { RequestHandler } from "express";

import { getAuthContext } from "../../types/auth.types.js";
import { parseResourceParams } from "../../utils/parseRequest.js";
import type { createReleaseManagementService } from "./release.service.js";

export function createReleaseController(
  service: ReturnType<typeof createReleaseManagementService>,
) {
  const create: RequestHandler = async (request, response, next) => {
    try {
      const input = createReleaseRequestSchema.parse(request.body);
      const result = await service.create(getAuthContext(request).userId, input);
      const body: ReleaseResponse = { data: { release: service.toDto(result) } };
      response.status(201).json(body);
    } catch (error) {
      next(error);
    }
  };

  const list: RequestHandler = async (request, response, next) => {
    try {
      const query = releaseListQuerySchema.parse(request.query);
      const result = await service.list(getAuthContext(request).userId, query);
      const totalPages = Math.ceil(result.total / query.limit);
      const body: ReleaseListResponse = {
        data: result.items.map(service.toDto),
        meta: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          totalPages,
          hasNext: query.page < totalPages,
          hasPrevious: query.page > 1,
        },
      };
      response.status(200).json(body);
    } catch (error) {
      next(error);
    }
  };

  const get: RequestHandler = async (request, response, next) => {
    try {
      const { releaseId } = parseResourceParams(releaseParamsSchema, request.params);
      const result = await service.get(getAuthContext(request).userId, releaseId);
      const body: ReleaseResponse = { data: { release: service.toDto(result) } };
      response.status(200).json(body);
    } catch (error) {
      next(error);
    }
  };

  const update: RequestHandler = async (request, response, next) => {
    try {
      const { releaseId } = parseResourceParams(releaseParamsSchema, request.params);
      const input = updateReleaseRequestSchema.parse(request.body);
      const result = await service.update(getAuthContext(request).userId, releaseId, input);
      const body: ReleaseResponse = { data: { release: service.toDto(result) } };
      response.status(200).json(body);
    } catch (error) {
      next(error);
    }
  };

  return { create, list, get, update };
}
