import type {
  Environment,
  LatestRunSummary,
  ReleaseDto,
  ReleaseTarget,
  RunStatus,
  RunSummary,
  RunVerdict,
  VerificationStatus,
} from "@releaseproof/contracts";
import type { Types } from "mongoose";

export interface ReleaseRecord {
  id: string;
  service: { id: string; name: string };
  version: string;
  environment: Environment;
  target: ReleaseTarget;
  requiredConfigKeys: string[];
  verificationStatus: VerificationStatus;
  latestRun: LatestRunSummary | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LatestRunAggregationRow {
  _id: Types.ObjectId;
  status: RunStatus;
  verdict: RunVerdict | null;
  startedAt: Date;
  completedAt: Date | null;
  durationMs: number | null;
  summary: RunSummary;
}

export interface ReleaseAggregationRow {
  _id: Types.ObjectId;
  service: { _id: Types.ObjectId; name: string };
  version: string;
  environment: Environment;
  target: ReleaseTarget;
  requiredConfigKeys: string[];
  verificationStatus: VerificationStatus;
  latestRun?: LatestRunAggregationRow;
  createdAt: Date;
  updatedAt: Date;
}

function toLatestRun(row: LatestRunAggregationRow): LatestRunSummary {
  return {
    id: row._id.toString(),
    status: row.status,
    verdict: row.verdict,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
    durationMs: row.durationMs,
    summary: row.summary,
  };
}

export function toReleaseRecord(row: ReleaseAggregationRow): ReleaseRecord {
  return {
    id: row._id.toString(),
    service: { id: row.service._id.toString(), name: row.service.name },
    version: row.version,
    environment: row.environment,
    target: row.target,
    requiredConfigKeys: row.requiredConfigKeys,
    verificationStatus: row.verificationStatus,
    latestRun: row.latestRun === undefined ? null : toLatestRun(row.latestRun),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toReleaseDto(release: ReleaseRecord): ReleaseDto {
  return {
    id: release.id,
    service: release.service,
    version: release.version,
    environment: release.environment,
    target: release.target,
    requiredConfigKeys: release.requiredConfigKeys,
    verificationStatus: release.verificationStatus,
    latestRun: release.latestRun,
    createdAt: release.createdAt.toISOString(),
    updatedAt: release.updatedAt.toISOString(),
  };
}
