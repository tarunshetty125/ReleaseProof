import type {
  CreateServiceRequest,
  ServiceListQuery,
  UpdateServiceRequest,
} from "@releaseproof/contracts";
import type { Connection } from "mongoose";

import { toServiceRecord, type ServiceRecord } from "./service.mapper.js";
import { getServiceModel } from "./service.model.js";

interface ServiceFilter {
  owner: string;
  name?: { $regex: string; $options: "i" };
}

export interface ServiceListResult {
  items: ServiceRecord[];
  total: number;
}

export interface ServiceRepository {
  create(
    ownerId: string,
    input: CreateServiceRequest & { nameKey: string },
  ): Promise<ServiceRecord>;
  findById(ownerId: string, serviceId: string): Promise<ServiceRecord | null>;
  list(ownerId: string, query: ServiceListQuery): Promise<ServiceListResult>;
  update(
    ownerId: string,
    serviceId: string,
    input: UpdateServiceRequest & { nameKey?: string },
  ): Promise<ServiceRecord | null>;
  ensureIndexes(): Promise<void>;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function serviceSort(sort: ServiceListQuery["sort"]): Record<string, 1 | -1> {
  const descending = sort.startsWith("-");
  const field = descending ? sort.slice(1) : sort;
  return { [field]: descending ? -1 : 1, _id: 1 };
}

export function createServiceRepository(connection: Connection): ServiceRepository {
  const model = getServiceModel(connection);

  return {
    async create(ownerId, input) {
      const document = await model.create({
        owner: ownerId,
        name: input.name,
        nameKey: input.nameKey,
        ...(input.description === undefined ? {} : { description: input.description }),
      });
      return toServiceRecord(document);
    },
    async findById(ownerId, serviceId) {
      const document = await model.findOne({ _id: serviceId, owner: ownerId }).exec();
      return document === null ? null : toServiceRecord(document);
    },
    async list(ownerId, query) {
      const filter: ServiceFilter = { owner: ownerId };
      if (query.search !== undefined)
        filter.name = { $regex: escapeRegExp(query.search), $options: "i" };

      const [documents, total] = await Promise.all([
        model
          .find(filter)
          .sort(serviceSort(query.sort))
          .skip((query.page - 1) * query.limit)
          .limit(query.limit)
          .exec(),
        model.countDocuments(filter).exec(),
      ]);
      return { items: documents.map(toServiceRecord), total };
    },
    async update(ownerId, serviceId, input) {
      const document = await model
        .findOneAndUpdate(
          { _id: serviceId, owner: ownerId },
          { $set: input },
          { returnDocument: "after", runValidators: true },
        )
        .exec();
      return document === null ? null : toServiceRecord(document);
    },
    async ensureIndexes() {
      await model.createIndexes();
    },
  };
}
