import { randomUUID } from "node:crypto";

import type { CheckResult, ReleaseSnapshot, RunVerdict } from "@releaseproof/contracts";
import type { Connection } from "mongoose";

import { toReleaseSnapshot, toRunRecord, type RunRecord } from "./run.mapper.js";
import { getRunModel } from "./run.model.js";
import type { RunDocument } from "./run.model.js";

const LEASE_MS = 30_000;

export interface FinalizeRunInput {
  ownerId: string;
  runId: string;
  lockToken: string;
  verdict: RunVerdict;
  checks: CheckResult[];
  summary: RunRecord["summary"];
  completedAt: Date;
  durationMs: number;
}

export interface RunRepository {
  findByIdempotencyKey(ownerId: string, releaseId: string, key: string): Promise<RunRecord | null>;
  findActiveByRelease(releaseId: string): Promise<RunRecord | null>;
  findById(ownerId: string, runId: string): Promise<RunRecord | null>;
  createRunning(
    ownerId: string,
    releaseId: string,
    key: string,
    snapshot: ReleaseSnapshot,
    startedAt?: Date,
  ): Promise<RunRecord>;
  finalizeRunning(input: FinalizeRunInput): Promise<RunRecord | null>;
  reclaimExpired(ownerId: string, runId: string, now?: Date): Promise<RunRecord | null>;
  recoverInterruptedAtStartup(now?: Date): Promise<number>;
  ensureIndexes(): Promise<void>;
}

function pendingChecks(snapshot: ReleaseSnapshot): CheckResult[] {
  return [
    {
      type: "health",
      status: "pending",
      code: "HEALTH_PENDING",
      message: "Health check is pending.",
      durationMs: 0,
      http: { expectedStatus: snapshot.target.expectedHealthStatus, actualStatus: null },
    },
    {
      type: "version",
      status: "pending",
      code: "VERSION_PENDING",
      message: "Version check is pending.",
      durationMs: 0,
      version: { field: snapshot.target.versionField, expected: snapshot.version, actual: null },
    },
    {
      type: "configuration",
      status: "pending",
      code: "CONFIGURATION_PENDING",
      message: "Configuration check is pending.",
      durationMs: 0,
      configuration: { requiredKeys: snapshot.requiredConfigKeys, findings: [] },
    },
  ];
}

function interruptedChecks(snapshot: ReleaseSnapshot): CheckResult[] {
  return pendingChecks(snapshot).map((check) => ({
    ...check,
    status: "error",
    code: "RUN_INTERRUPTED",
    message: "Run was interrupted before verification completed.",
  })) as CheckResult[];
}

function interruptionUpdate(document: RunDocument, now: Date) {
  return {
    $set: {
      status: "completed",
      verdict: "error",
      checks: interruptedChecks(toReleaseSnapshot(document.releaseSnapshot)),
      summary: { total: 3, passed: 0, failed: 0, error: 3, pending: 0 },
      completedAt: now,
      durationMs: Math.max(0, now.getTime() - document.startedAt.getTime()),
    },
    $unset: { lockToken: 1, leaseExpiresAt: 1 },
  };
}

export function createRunRepository(connection: Connection): RunRepository {
  const model = getRunModel(connection);

  return {
    async findByIdempotencyKey(ownerId, releaseId, key) {
      const document = await model
        .findOne({ owner: ownerId, release: releaseId, idempotencyKey: key })
        .exec();
      return document === null ? null : toRunRecord(document);
    },
    async findActiveByRelease(releaseId) {
      const document = await model.findOne({ release: releaseId, status: "running" }).exec();
      return document === null ? null : toRunRecord(document);
    },
    async findById(ownerId, runId) {
      const document = await model.findOne({ _id: runId, owner: ownerId }).exec();
      return document === null ? null : toRunRecord(document);
    },
    async createRunning(ownerId, releaseId, key, snapshot, startedAt = new Date()) {
      const document = await model.create({
        owner: ownerId,
        service: snapshot.serviceId,
        release: releaseId,
        idempotencyKey: key,
        status: "running",
        verdict: null,
        releaseSnapshot: snapshot,
        checks: pendingChecks(snapshot),
        summary: { total: 3, passed: 0, failed: 0, error: 0, pending: 3 },
        startedAt,
        completedAt: null,
        durationMs: null,
        leaseExpiresAt: new Date(startedAt.getTime() + LEASE_MS),
        lockToken: randomUUID(),
      });
      return toRunRecord(document);
    },
    async finalizeRunning(input) {
      const document = await model
        .findOneAndUpdate(
          { _id: input.runId, owner: input.ownerId, status: "running", lockToken: input.lockToken },
          {
            $set: {
              status: "completed",
              verdict: input.verdict,
              checks: input.checks,
              summary: input.summary,
              completedAt: input.completedAt,
              durationMs: input.durationMs,
            },
            $unset: { lockToken: 1, leaseExpiresAt: 1 },
          },
          { returnDocument: "after", runValidators: true },
        )
        .exec();
      return document === null ? null : toRunRecord(document);
    },
    async reclaimExpired(ownerId, runId, now = new Date()) {
      const existing = await model.findById(runId).exec();
      if (existing === null) return null;
      const document = await model
        .findOneAndUpdate(
          { _id: runId, owner: ownerId, status: "running", leaseExpiresAt: { $lte: now } },
          interruptionUpdate(existing, now),
          { returnDocument: "after", runValidators: true },
        )
        .exec();
      return document === null ? null : toRunRecord(document);
    },
    async recoverInterruptedAtStartup(now = new Date()) {
      const running = await model.find({ status: "running" }).exec();
      let recovered = 0;
      for (const document of running) {
        const result = await model
          .updateOne({ _id: document._id, status: "running" }, interruptionUpdate(document, now))
          .exec();
        if (result.modifiedCount === 1) recovered += 1;
      }
      return recovered;
    },
    async ensureIndexes() {
      await model.createIndexes();
    },
  };
}
