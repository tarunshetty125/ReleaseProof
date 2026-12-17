import type {
  CreateReleaseRequest,
  Environment,
  ReleaseListQuery,
  UpdateReleaseRequest,
} from "@releaseproof/contracts";
import { Types, type Connection, type PipelineStage } from "mongoose";

import {
  toReleaseRecord,
  type ReleaseAggregationRow,
  type ReleaseRecord,
} from "./release.mapper.js";
import { getReleaseModel } from "./release.model.js";

interface ReleaseFilter {
  owner: Types.ObjectId;
  service?: Types.ObjectId;
  environment?: Environment;
  version?: { $regex: string; $options: "i" };
}

export interface ReleaseListResult {
  items: ReleaseRecord[];
  total: number;
}

export interface ReleaseRepository {
  create(ownerId: string, input: CreateReleaseRequest): Promise<ReleaseRecord>;
  findById(ownerId: string, releaseId: string): Promise<ReleaseRecord | null>;
  list(ownerId: string, query: ReleaseListQuery): Promise<ReleaseListResult>;
  update(
    ownerId: string,
    releaseId: string,
    input: UpdateReleaseRequest,
  ): Promise<ReleaseRecord | null>;
  ensureIndexes(): Promise<void>;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function releaseFilter(ownerId: string, query: ReleaseListQuery): ReleaseFilter {
  const filter: ReleaseFilter = { owner: new Types.ObjectId(ownerId) };
  if (query.serviceId !== undefined) filter.service = new Types.ObjectId(query.serviceId);
  if (query.environment !== undefined) filter.environment = query.environment;
  if (query.search !== undefined)
    filter.version = { $regex: escapeRegExp(query.search), $options: "i" };
  return filter;
}

function releaseSort(sort: ReleaseListQuery["sort"]): Record<string, 1 | -1> {
  const descending = sort.startsWith("-");
  const field = descending ? sort.slice(1) : sort;
  return { [field]: descending ? -1 : 1, _id: 1 };
}

function lookupStages(): PipelineStage[] {
  return [
    { $lookup: { from: "services", localField: "service", foreignField: "_id", as: "service" } },
    { $unwind: "$service" },
    {
      $lookup: {
        from: "runs",
        let: { releaseId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$release", "$$releaseId"] } } },
          { $sort: { createdAt: -1 } },
          { $limit: 1 },
        ],
        as: "latestRun",
      },
    },
    { $unwind: { path: "$latestRun", preserveNullAndEmptyArrays: true } },
    {
      $addFields: {
        verificationStatus: {
          $cond: [
            { $eq: [{ $ifNull: ["$latestRun", null] }, null] },
            "unverified",
            { $cond: [{ $eq: ["$latestRun.status", "running"] }, "running", "$latestRun.verdict"] },
          ],
        },
      },
    },
    {
      $project: {
        _id: 1,
        service: { _id: 1, name: 1 },
        version: 1,
        environment: 1,
        target: 1,
        requiredConfigKeys: 1,
        verificationStatus: 1,
        latestRun: {
          _id: 1,
          status: 1,
          verdict: 1,
          startedAt: 1,
          completedAt: 1,
          durationMs: 1,
          summary: 1,
        },
        createdAt: 1,
        updatedAt: 1,
      },
    },
  ];
}

function statusFilter(query: ReleaseListQuery): PipelineStage[] {
  return query.verificationStatus === undefined
    ? []
    : [{ $match: { verificationStatus: query.verificationStatus } }];
}

export function createReleaseRepository(connection: Connection): ReleaseRepository {
  const model = getReleaseModel(connection);

  return {
    async create(ownerId, input) {
      const document = await model.create({
        owner: ownerId,
        service: input.serviceId,
        version: input.version,
        environment: input.environment,
        target: input.target,
        requiredConfigKeys: input.requiredConfigKeys,
      });
      const release = await this.findById(ownerId, document._id.toString());
      if (release === null) throw new Error("Created release could not be read back.");
      return release;
    },
    async findById(ownerId, releaseId) {
      const rows = await model
        .aggregate<ReleaseAggregationRow>([
          { $match: { _id: new Types.ObjectId(releaseId), owner: new Types.ObjectId(ownerId) } },
          ...lookupStages(),
        ])
        .exec();
      const row = rows[0];
      return row === undefined ? null : toReleaseRecord(row);
    },
    async list(ownerId, query) {
      const filter = releaseFilter(ownerId, query);
      const [rows, totalRows] = await Promise.all([
        model
          .aggregate<ReleaseAggregationRow>([
            { $match: filter },
            ...lookupStages(),
            ...statusFilter(query),
            { $sort: releaseSort(query.sort) },
            { $skip: (query.page - 1) * query.limit },
            { $limit: query.limit },
          ])
          .exec(),
        model
          .aggregate<{ total: number }>([
            { $match: filter },
            ...lookupStages(),
            ...statusFilter(query),
            { $count: "total" },
          ])
          .exec(),
      ]);
      return { items: rows.map(toReleaseRecord), total: totalRows[0]?.total ?? 0 };
    },
    async update(ownerId, releaseId, input) {
      const document = await model
        .findOneAndUpdate(
          { _id: releaseId, owner: ownerId },
          { $set: input },
          { returnDocument: "after", runValidators: true },
        )
        .exec();
      return document === null ? null : this.findById(ownerId, document._id.toString());
    },
    async ensureIndexes() {
      await model.createIndexes();
    },
  };
}
