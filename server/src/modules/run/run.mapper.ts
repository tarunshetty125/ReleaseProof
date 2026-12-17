import type {
  CheckResult,
  LatestRunSummary,
  ReleaseSnapshot,
  RunDto,
  RunStatus,
  RunVerdict,
} from "@releaseproof/contracts";

import type { RunCheckEntity, RunDocument } from "./run.model.js";

export interface RunRecord {
  id: string;
  ownerId: string;
  serviceId: string;
  releaseId: string;
  idempotencyKey: string;
  status: RunStatus;
  verdict: RunVerdict | null;
  releaseSnapshot: ReleaseSnapshot;
  checks: CheckResult[];
  summary: { total: 3; passed: number; failed: number; error: number; pending: number };
  startedAt: Date;
  completedAt: Date | null;
  durationMs: number | null;
  leaseExpiresAt?: Date;
  lockToken?: string;
}

function toCheckResult(check: RunCheckEntity): CheckResult {
  const base = {
    status: check.status,
    code: check.code,
    message: check.message,
    durationMs: check.durationMs,
  };
  if (check.type === "health") {
    return {
      type: "health",
      ...base,
      http: {
        expectedStatus: check.http?.expectedStatus ?? 200,
        actualStatus: check.http?.actualStatus ?? null,
      },
    };
  }
  if (check.type === "version") {
    return {
      type: "version",
      ...base,
      version: {
        field: check.version?.field ?? "version",
        expected: check.version?.expected ?? "",
        actual: check.version?.actual ?? null,
      },
    };
  }
  return {
    type: "configuration",
    ...base,
    configuration: {
      requiredKeys: [...(check.configuration?.requiredKeys ?? [])],
      findings: (check.configuration?.findings ?? []).map((finding) => ({
        key: finding.key,
        reason: finding.reason,
      })),
    },
  };
}

export function toReleaseSnapshot(snapshot: RunDocument["releaseSnapshot"]): ReleaseSnapshot {
  return {
    releaseId: snapshot.releaseId.toString(),
    serviceId: snapshot.serviceId.toString(),
    version: snapshot.version,
    environment: snapshot.environment,
    target: {
      baseUrl: snapshot.target.baseUrl,
      healthPath: snapshot.target.healthPath,
      expectedHealthStatus: snapshot.target.expectedHealthStatus,
      versionPath: snapshot.target.versionPath,
      versionField: snapshot.target.versionField,
    },
    requiredConfigKeys: [...snapshot.requiredConfigKeys],
  };
}

export function toRunRecord(document: RunDocument): RunRecord {
  return {
    id: document._id.toString(),
    ownerId: document.owner.toString(),
    serviceId: document.service.toString(),
    releaseId: document.release.toString(),
    idempotencyKey: document.idempotencyKey,
    status: document.status,
    verdict: document.verdict,
    releaseSnapshot: toReleaseSnapshot(document.releaseSnapshot),
    checks: document.checks.map(toCheckResult),
    summary: {
      total: document.summary.total,
      passed: document.summary.passed,
      failed: document.summary.failed,
      error: document.summary.error,
      pending: document.summary.pending,
    },
    startedAt: document.startedAt,
    completedAt: document.completedAt,
    durationMs: document.durationMs,
    ...(document.leaseExpiresAt === undefined ? {} : { leaseExpiresAt: document.leaseExpiresAt }),
    ...(document.lockToken === undefined ? {} : { lockToken: document.lockToken }),
  };
}

export function toRunDto(run: RunRecord): RunDto {
  return {
    id: run.id,
    release: run.releaseId,
    status: run.status,
    verdict: run.verdict,
    releaseSnapshot: run.releaseSnapshot,
    checks: run.checks,
    summary: run.summary,
    startedAt: run.startedAt.toISOString(),
    completedAt: run.completedAt?.toISOString() ?? null,
    durationMs: run.durationMs,
  };
}

export function toLatestRunSummary(run: RunRecord): LatestRunSummary {
  return {
    id: run.id,
    status: run.status,
    verdict: run.verdict,
    startedAt: run.startedAt.toISOString(),
    completedAt: run.completedAt?.toISOString() ?? null,
    durationMs: run.durationMs,
    summary: run.summary,
  };
}
