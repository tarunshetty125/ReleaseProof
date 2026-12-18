import type {
  CreateServiceRequest,
  ServiceDto,
  ServiceListQuery,
  ServiceListResponse,
  ServiceResponse,
  UpdateServiceRequest,
} from "@releaseproof/contracts";
import { serviceListResponseSchema, serviceResponseSchema } from "@releaseproof/contracts";

import { axiosInstance } from "./axios.js";
import { parseWithSchema, requestConfig } from "./contract.js";

function queryString(query: ServiceListQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(query.page));
  params.set("limit", String(query.limit));
  params.set("sort", query.sort);
  if (query.search !== undefined) params.set("search", query.search);
  return params.toString();
}

export async function listServices(
  query: ServiceListQuery,
  signal?: AbortSignal,
): Promise<ServiceListResponse> {
  const response = await axiosInstance.get<ServiceListResponse>(
    `/services?${queryString(query)}`,
    requestConfig(signal),
  );
  return parseWithSchema(serviceListResponseSchema, response.data);
}

export async function createService(
  input: CreateServiceRequest,
): Promise<ServiceResponse["data"]["service"]> {
  const response = await axiosInstance.post<ServiceResponse>("/services", input);
  return parseWithSchema(serviceResponseSchema, response.data).data.service;
}

export async function getService(serviceId: string, signal?: AbortSignal): Promise<ServiceDto> {
  const response = await axiosInstance.get<ServiceResponse>(
    `/services/${serviceId}`,
    requestConfig(signal),
  );
  return parseWithSchema(serviceResponseSchema, response.data).data.service;
}

export async function updateService(
  serviceId: string,
  input: UpdateServiceRequest,
): Promise<ServiceDto> {
  const response = await axiosInstance.patch<ServiceResponse>(`/services/${serviceId}`, input);
  return parseWithSchema(serviceResponseSchema, response.data).data.service;
}
