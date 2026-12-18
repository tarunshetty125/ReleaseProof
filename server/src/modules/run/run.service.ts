import type { ConfigurationInput, ReleaseSnapshot } from "@releaseproof/contracts";
import { configurationInputSchema, SENSITIVE_CONFIGURATION_MESSAGE } from "@releaseproof/contracts";
import mongoose from "mongoose";
import { ZodError } from "zod";

import { ApiError } from "../../utils/ApiError.js";
import { executeReadiness } from "../readiness/readiness.engine.js";
import { calculateVerdict, summarizeChecks } from "../readiness/readiness.verdict.js";
import type { ReleaseRepository } from "../release/release.repository.js";
import type { TargetPolicy } from "../target/target.types.js";
import { toRunDto } from "./run.mapper.js";
import type { RunRecord } from "./run.mapper.js";
import type { RunRepository } from "./run.repository.js";

export interface RunCreationResult {
  run: RunRecord;
  httpStatus: 200 | 201 | 202;
}

function completedResult(run: RunRecord): RunCreationResult {
  return { run, httpStatus: run.status === "completed" ? 200 : 202 };
}

export function createRunService(
  runs: RunRepository,
  releases: ReleaseRepository,
  policy: TargetPolicy,
) {
  return {
    async create(
      ownerId: string,
      releaseId: string,
      idempotencyKey: string,
      configuration: ConfigurationInput,
    ): Promise<RunCreationResult> {
      const release = await releases.findById(ownerId, releaseId);
      if (release === null) throw new ApiError(404, "RELEASE_NOT_FOUND", "Release not found.");

      const existing = await runs.findByIdempotencyKey(ownerId, releaseId, idempotencyKey);
      if (existing !== null) return completedResult(existing);

      try {
        configurationInputSchema.parse(configuration);
      } catch (error) {
        if (
          error instanceof ZodError &&
          error.issues.some((issue) => issue.message === SENSITIVE_CONFIGURATION_MESSAGE)
        ) {
          throw new ApiError(
            422,
            "SENSITIVE_CONFIGURATION_REJECTED",
            "Sensitive configuration is not allowed.",
          );
        }
        throw error;
      }

      const active = await runs.findActiveByRelease(releaseId);
      if (active !== null) {
        const now = new Date();
        if (active.leaseExpiresAt === undefined || active.leaseExpiresAt > now) {
          if (active.ownerId === ownerId && active.idempotencyKey === idempotencyKey) {
            return completedResult(active);
          }
          throw new ApiError(
            409,
            "RUN_IN_PROGRESS",
            "A verification run is already in progress for this release.",
          );
        }
        await runs.reclaimExpired(ownerId, active.id, now);
      }

      const snapshot: ReleaseSnapshot = {
        releaseId: release.id,
        serviceId: release.service.id,
        version: release.version,
        environment: release.environment,
        target: release.target,
        requiredConfigKeys: release.requiredConfigKeys,
      };

      let running: RunRecord;
      try {
        running = await runs.createRunning(ownerId, releaseId, idempotencyKey, snapshot);
      } catch (error) {
        if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
          const duplicate = await runs.findByIdempotencyKey(ownerId, releaseId, idempotencyKey);
          if (duplicate !== null) return completedResult(duplicate);
          throw new ApiError(
            409,
            "RUN_IN_PROGRESS",
            "A verification run is already in progress for this release.",
          );
        }
        throw error;
      }

      const startedAt = running.startedAt.getTime();
      const checks = await executeReadiness({
        target: snapshot.target,
        expectedVersion: snapshot.version,
        requiredConfigKeys: snapshot.requiredConfigKeys,
        configuration,
        policy,
      });
      const completedAt = new Date();
      const lockToken = running.lockToken;
      if (lockToken === undefined) throw new Error("Running execution is missing its lock token.");

      const finalized = await runs.finalizeRunning({
        ownerId,
        runId: running.id,
        lockToken,
        verdict: calculateVerdict(checks),
        checks,
        summary: summarizeChecks(checks),
        completedAt,
        durationMs: Math.max(0, completedAt.getTime() - startedAt),
      });

      if (finalized !== null) return { run: finalized, httpStatus: 201 };
      const current = await runs.findById(ownerId, running.id);
      if (current === null) throw new Error("Finalized run could not be retrieved.");
      return completedResult(current);
    },
    async get(ownerId: string, runId: string): Promise<RunRecord> {
      const run = await runs.findById(ownerId, runId);
      if (run === null) throw new ApiError(404, "RUN_NOT_FOUND", "Run not found.");
      return run;
    },
    toDto: toRunDto,
  };
}
