import type {
  ConfigurationInput,
  CreateRunRequest,
  RunDto,
  RunResponse,
} from "@releaseproof/contracts";
import { runResponseSchema } from "@releaseproof/contracts";

import { axiosInstance } from "./axios.js";
import { parseWithSchema, requestConfig } from "./contract.js";

export async function createRun(
  releaseId: string,
  configuration: ConfigurationInput,
  idempotencyKey: string,
): Promise<RunDto> {
  const body: CreateRunRequest = { configuration };
  const response = await axiosInstance.post<RunResponse>(`/releases/${releaseId}/runs`, body, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return parseWithSchema(runResponseSchema, response.data).data.run;
}

export async function getRun(runId: string, signal?: AbortSignal): Promise<RunDto> {
  const response = await axiosInstance.get<RunResponse>(`/runs/${runId}`, requestConfig(signal));
  return parseWithSchema(runResponseSchema, response.data).data.run;
}
