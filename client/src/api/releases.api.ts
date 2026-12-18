import type {
  CreateReleaseRequest,
  ReleaseDto,
  ReleaseListQuery,
  ReleaseListResponse,
  ReleaseResponse,
  UpdateReleaseRequest,
} from "@releaseproof/contracts";
import { releaseListResponseSchema, releaseResponseSchema } from "@releaseproof/contracts";

import { axiosInstance } from "./axios.js";
import { parseWithSchema, requestConfig } from "./contract.js";

function queryString(query: ReleaseListQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(query.page));
  params.set("limit", String(query.limit));
  params.set("sort", query.sort);
  if (query.serviceId !== undefined) params.set("serviceId", query.serviceId);
  if (query.environment !== undefined) params.set("environment", query.environment);
  if (query.verificationStatus !== undefined)
    params.set("verificationStatus", query.verificationStatus);
  if (query.search !== undefined) params.set("search", query.search);
  return params.toString();
}

export async function listReleases(
  query: ReleaseListQuery,
  signal?: AbortSignal,
): Promise<ReleaseListResponse> {
  const response = await axiosInstance.get<ReleaseListResponse>(
    `/releases?${queryString(query)}`,
    requestConfig(signal),
  );
  return parseWithSchema(releaseListResponseSchema, response.data);
}

export async function createRelease(input: CreateReleaseRequest): Promise<ReleaseDto> {
  const response = await axiosInstance.post<ReleaseResponse>("/releases", input);
  return parseWithSchema(releaseResponseSchema, response.data).data.release;
}

export async function getRelease(releaseId: string, signal?: AbortSignal): Promise<ReleaseDto> {
  const response = await axiosInstance.get<ReleaseResponse>(
    `/releases/${releaseId}`,
    requestConfig(signal),
  );
  return parseWithSchema(releaseResponseSchema, response.data).data.release;
}

export async function updateRelease(
  releaseId: string,
  input: UpdateReleaseRequest,
): Promise<ReleaseDto> {
  const response = await axiosInstance.patch<ReleaseResponse>(`/releases/${releaseId}`, input);
  return parseWithSchema(releaseResponseSchema, response.data).data.release;
}
