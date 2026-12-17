import type {
  CreateReleaseRequest,
  ReleaseListQuery,
  UpdateReleaseRequest,
} from "@releaseproof/contracts";
import type { ReleaseRecord } from "./release.mapper.js";
import mongoose from "mongoose";

import { ApiError } from "../../utils/ApiError.js";
import { validateReleaseTarget } from "../target/target.policy.js";
import { TargetError } from "../target/target.errors.js";
import type { TargetPolicy } from "../target/target.types.js";
import type { ServiceRepository } from "../service/service.repository.js";
import { toReleaseDto } from "./release.mapper.js";
import type { ReleaseListResult, ReleaseRepository } from "./release.repository.js";

function isDuplicateReleaseError(error: unknown): boolean {
  return error instanceof mongoose.mongo.MongoServerError && error.code === 11000;
}

function validateTarget(target: { baseUrl: string }, policy: TargetPolicy): void {
  try {
    validateReleaseTarget(target, policy);
  } catch (error) {
    if (error instanceof TargetError) {
      throw new ApiError(422, "TARGET_NOT_ALLOWED", "Target is not allowed.");
    }
    throw error;
  }
}

export function createReleaseManagementService(
  releases: ReleaseRepository,
  services: ServiceRepository,
  targetPolicy: TargetPolicy,
) {
  return {
    async create(ownerId: string, input: CreateReleaseRequest) {
      const service = await services.findById(ownerId, input.serviceId);
      if (service === null) throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found.");
      validateTarget(input.target, targetPolicy);

      try {
        return await releases.create(ownerId, input);
      } catch (error) {
        if (isDuplicateReleaseError(error)) {
          throw new ApiError(
            409,
            "RELEASE_ALREADY_EXISTS",
            "This release already exists for the service and environment.",
          );
        }
        throw error;
      }
    },
    list(ownerId: string, query: ReleaseListQuery): Promise<ReleaseListResult> {
      return releases.list(ownerId, query);
    },
    async get(ownerId: string, releaseId: string): Promise<ReleaseRecord> {
      const release = await releases.findById(ownerId, releaseId);
      if (release === null) throw new ApiError(404, "RELEASE_NOT_FOUND", "Release not found.");
      return release;
    },
    async update(ownerId: string, releaseId: string, input: UpdateReleaseRequest) {
      if (input.target !== undefined) validateTarget(input.target, targetPolicy);
      try {
        const release = await releases.update(ownerId, releaseId, input);
        if (release === null) throw new ApiError(404, "RELEASE_NOT_FOUND", "Release not found.");
        return release;
      } catch (error) {
        if (isDuplicateReleaseError(error)) {
          throw new ApiError(
            409,
            "RELEASE_ALREADY_EXISTS",
            "This release already exists for the service and environment.",
          );
        }
        throw error;
      }
    },
    toDto: toReleaseDto,
  };
}
