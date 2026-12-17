import type {
  CheckStatus,
  CheckType,
  ConfigurationFindingReason,
  ReleaseSnapshot,
  ReleaseTarget,
  RunStatus,
  RunSummary,
  RunVerdict,
} from "@releaseproof/contracts";
import { Schema, type Connection, type HydratedDocument, type Model, type Types } from "mongoose";

export interface RunCheckEntity {
  type: CheckType;
  status: CheckStatus;
  code: string;
  message: string;
  durationMs: number;
  http?: { expectedStatus: number; actualStatus: number | null };
  version?: { field: string; expected: string; actual: string | null };
  configuration?: {
    requiredKeys: string[];
    findings: { key: string; reason: ConfigurationFindingReason }[];
  };
}

export interface ReleaseSnapshotEntity extends Omit<ReleaseSnapshot, "releaseId" | "serviceId"> {
  releaseId: Types.ObjectId;
  serviceId: Types.ObjectId;
}

export interface RunEntity {
  owner: Types.ObjectId;
  service: Types.ObjectId;
  release: Types.ObjectId;
  idempotencyKey: string;
  status: RunStatus;
  verdict: RunVerdict | null;
  releaseSnapshot: ReleaseSnapshotEntity;
  checks: RunCheckEntity[];
  summary: RunSummary;
  startedAt: Date;
  completedAt: Date | null;
  durationMs: number | null;
  leaseExpiresAt?: Date;
  lockToken?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type RunDocument = HydratedDocument<RunEntity>;
export type RunModel = Model<RunEntity>;

const targetSchema = new Schema<ReleaseTarget>(
  {
    baseUrl: { type: String, required: true, maxlength: 2048 },
    healthPath: { type: String, required: true },
    expectedHealthStatus: { type: Number, required: true, min: 200, max: 399 },
    versionPath: { type: String, required: true },
    versionField: { type: String, required: true, maxlength: 64 },
  },
  { _id: false },
);

const snapshotSchema = new Schema<ReleaseSnapshotEntity>(
  {
    releaseId: { type: Schema.Types.ObjectId, required: true },
    serviceId: { type: Schema.Types.ObjectId, required: true },
    version: { type: String, required: true, maxlength: 50 },
    environment: { type: String, required: true, enum: ["development", "staging", "production"] },
    target: { type: targetSchema, required: true },
    requiredConfigKeys: { type: [String], required: true },
  },
  { _id: false },
);

const httpEvidenceSchema = new Schema(
  {
    expectedStatus: { type: Number, required: true, min: 200, max: 399 },
    actualStatus: { type: Number, default: null },
  },
  { _id: false },
);

const versionEvidenceSchema = new Schema(
  {
    field: { type: String, required: true, maxlength: 64 },
    expected: { type: String, required: true, maxlength: 50 },
    actual: { type: String, maxlength: 128, default: null },
  },
  { _id: false },
);

const configurationEvidenceSchema = new Schema(
  {
    requiredKeys: { type: [String], required: true },
    findings: {
      type: [
        {
          _id: false,
          key: { type: String, required: true, maxlength: 128 },
          reason: {
            type: String,
            required: true,
            enum: ["missing", "empty", "placeholder", "invalid_type"],
          },
        },
      ],
      required: true,
    },
  },
  { _id: false },
);

const checkSchema = new Schema<RunCheckEntity>(
  {
    type: { type: String, required: true, enum: ["health", "version", "configuration"] },
    status: { type: String, required: true, enum: ["pending", "passed", "failed", "error"] },
    code: { type: String, required: true, maxlength: 64 },
    message: { type: String, required: true, maxlength: 300 },
    durationMs: { type: Number, required: true, min: 0 },
    http: { type: httpEvidenceSchema, default: undefined },
    version: { type: versionEvidenceSchema, default: undefined },
    configuration: { type: configurationEvidenceSchema, default: undefined },
  },
  { _id: false },
);

const runSchema = new Schema<RunEntity>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    service: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    release: { type: Schema.Types.ObjectId, ref: "Release", required: true },
    idempotencyKey: { type: String, required: true, lowercase: true, trim: true },
    status: { type: String, required: true, enum: ["running", "completed"], default: "running" },
    verdict: { type: String, enum: ["passed", "failed", "error", null], default: null },
    releaseSnapshot: { type: snapshotSchema, required: true },
    checks: { type: [checkSchema], required: true },
    summary: {
      total: { type: Number, required: true, default: 3 },
      passed: { type: Number, required: true, min: 0, max: 3, default: 0 },
      failed: { type: Number, required: true, min: 0, max: 3, default: 0 },
      error: { type: Number, required: true, min: 0, max: 3, default: 0 },
      pending: { type: Number, required: true, min: 0, max: 3, default: 3 },
    },
    startedAt: { type: Date, required: true },
    completedAt: { type: Date, default: null },
    durationMs: { type: Number, min: 0, default: null },
    leaseExpiresAt: { type: Date },
    lockToken: { type: String, select: false },
  },
  { timestamps: true, strict: true, collection: "runs" },
);

runSchema.index({ release: 1, createdAt: -1 });
runSchema.index({ owner: 1, createdAt: -1 });
runSchema.index({ release: 1, idempotencyKey: 1 }, { unique: true });
runSchema.index(
  { release: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "running" } },
);

export function getRunModel(connection: Connection): RunModel {
  return connection.modelNames().includes("Run")
    ? connection.model<RunEntity>("Run")
    : connection.model<RunEntity>("Run", runSchema);
}
