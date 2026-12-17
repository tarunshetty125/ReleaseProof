import type { ServiceDto } from "@releaseproof/contracts";

import type { ServiceDocument } from "./service.model.js";

export interface ServiceRecord {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export function toServiceRecord(document: ServiceDocument): ServiceRecord {
  return {
    id: document._id.toString(),
    name: document.name,
    ...(document.description === undefined ? {} : { description: document.description }),
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

export function toServiceDto(service: ServiceRecord): ServiceDto {
  return {
    id: service.id,
    name: service.name,
    ...(service.description === undefined ? {} : { description: service.description }),
    createdAt: service.createdAt.toISOString(),
    updatedAt: service.updatedAt.toISOString(),
  };
}
