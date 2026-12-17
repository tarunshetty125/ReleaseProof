import type {
  CreateServiceRequest,
  ServiceListQuery,
  UpdateServiceRequest,
} from "@releaseproof/contracts";
import type { ServiceRecord } from "./service.mapper.js";
import mongoose from "mongoose";

import { ApiError } from "../../utils/ApiError.js";
import { toServiceDto } from "./service.mapper.js";
import type { ServiceListResult, ServiceRepository } from "./service.repository.js";

function isDuplicateNameError(error: unknown): boolean {
  return error instanceof mongoose.mongo.MongoServerError && error.code === 11000;
}

function normalizeNameKey(name: string): string {
  return name.trim().toLowerCase();
}

export function createServiceManagementService(repository: ServiceRepository) {
  return {
    async create(ownerId: string, input: CreateServiceRequest) {
      try {
        return await repository.create(ownerId, {
          ...input,
          nameKey: normalizeNameKey(input.name),
        });
      } catch (error) {
        if (isDuplicateNameError(error)) {
          throw new ApiError(
            409,
            "SERVICE_ALREADY_EXISTS",
            "A service with this name already exists.",
          );
        }
        throw error;
      }
    },
    list(ownerId: string, query: ServiceListQuery): Promise<ServiceListResult> {
      return repository.list(ownerId, query);
    },
    async get(ownerId: string, serviceId: string): Promise<ServiceRecord> {
      const service = await repository.findById(ownerId, serviceId);
      if (service === null) throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found.");
      return service;
    },
    async update(ownerId: string, serviceId: string, input: UpdateServiceRequest) {
      try {
        const service = await repository.update(ownerId, serviceId, {
          ...input,
          ...(input.name === undefined ? {} : { nameKey: normalizeNameKey(input.name) }),
        });
        if (service === null) throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found.");
        return service;
      } catch (error) {
        if (isDuplicateNameError(error)) {
          throw new ApiError(
            409,
            "SERVICE_ALREADY_EXISTS",
            "A service with this name already exists.",
          );
        }
        throw error;
      }
    },
    toDto: toServiceDto,
  };
}
