import type { Environment, ReleaseTarget } from "@releaseproof/contracts";
import { Schema, type Connection, type HydratedDocument, type Model, type Types } from "mongoose";

export interface ReleaseEntity {
  owner: Types.ObjectId;
  service: Types.ObjectId;
  version: string;
  environment: Environment;
  target: ReleaseTarget;
  requiredConfigKeys: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type ReleaseDocument = HydratedDocument<ReleaseEntity>;
export type ReleaseModel = Model<ReleaseEntity>;

const targetSchema = new Schema<ReleaseTarget>(
  {
    baseUrl: { type: String, required: true, maxlength: 2048 },
    healthPath: { type: String, required: true, default: "/health" },
    expectedHealthStatus: { type: Number, required: true, min: 200, max: 399, default: 200 },
    versionPath: { type: String, required: true, default: "/version" },
    versionField: { type: String, required: true, maxlength: 64, default: "version" },
  },
  { _id: false },
);

const releaseSchema = new Schema<ReleaseEntity>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    service: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    version: { type: String, required: true, match: /^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/ },
    environment: { type: String, required: true, enum: ["development", "staging", "production"] },
    target: { type: targetSchema, required: true },
    requiredConfigKeys: {
      type: [String],
      required: true,
      validate: {
        validator: (value: string[]) =>
          value.length >= 1 && value.length <= 20 && new Set(value).size === value.length,
        message: "Required configuration keys must contain 1–20 unique values.",
      },
    },
  },
  { timestamps: true, strict: true, collection: "releases" },
);

releaseSchema.index({ owner: 1, service: 1, environment: 1, version: 1 }, { unique: true });
releaseSchema.index({ owner: 1, createdAt: -1 });
releaseSchema.index({ owner: 1, service: 1, createdAt: -1 });

export function getReleaseModel(connection: Connection): ReleaseModel {
  return connection.modelNames().includes("Release")
    ? connection.model<ReleaseEntity>("Release")
    : connection.model<ReleaseEntity>("Release", releaseSchema);
}
