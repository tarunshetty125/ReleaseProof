import {
  createServiceRequestSchema,
  serviceListQuerySchema,
  serviceParamsSchema,
  updateServiceRequestSchema,
  type ServiceListResponse,
  type ServiceResponse,
} from "@releaseproof/contracts";
import type { RequestHandler } from "express";

import { getAuthContext } from "../../types/auth.types.js";
import { parseResourceParams } from "../../utils/parseRequest.js";
import type { createServiceManagementService } from "./service.service.js";

export function createServiceController(
  service: ReturnType<typeof createServiceManagementService>,
) {
  const create: RequestHandler = async (request, response, next) => {
    try {
      const input = createServiceRequestSchema.parse(request.body);
      const result = await service.create(getAuthContext(request).userId, input);
      const body: ServiceResponse = { data: { service: service.toDto(result) } };
      response.status(201).json(body);
    } catch (error) {
      next(error);
    }
  };

  const list: RequestHandler = async (request, response, next) => {
    try {
      const query = serviceListQuerySchema.parse(request.query);
      const result = await service.list(getAuthContext(request).userId, query);
      const body: ServiceListResponse = {
        data: result.items.map(service.toDto),
        meta: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          totalPages: Math.ceil(result.total / query.limit),
          hasNext: query.page < Math.ceil(result.total / query.limit),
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
      const { serviceId } = parseResourceParams(serviceParamsSchema, request.params);
      const result = await service.get(getAuthContext(request).userId, serviceId);
      const body: ServiceResponse = { data: { service: service.toDto(result) } };
      response.status(200).json(body);
    } catch (error) {
      next(error);
    }
  };

  const update: RequestHandler = async (request, response, next) => {
    try {
      const { serviceId } = parseResourceParams(serviceParamsSchema, request.params);
      const input = updateServiceRequestSchema.parse(request.body);
      const result = await service.update(getAuthContext(request).userId, serviceId, input);
      const body: ServiceResponse = { data: { service: service.toDto(result) } };
      response.status(200).json(body);
    } catch (error) {
      next(error);
    }
  };

  return { create, list, get, update };
}
