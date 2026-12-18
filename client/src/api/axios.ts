import type { ApiErrorDetail } from "@releaseproof/contracts";
import axios, { AxiosError } from "axios";

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly status?: number;
  public readonly requestId?: string;
  public readonly details?: ApiErrorDetail[];

  public constructor(
    code: string,
    message: string,
    options: { status?: number; requestId?: string; details?: ApiErrorDetail[] } = {},
  ) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    if (options.status !== undefined) this.status = options.status;
    if (options.requestId !== undefined) this.requestId = options.requestId;
    if (options.details !== undefined) this.details = options.details;
  }
}

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const body: unknown = error.response?.data;
    if (typeof body === "object" && body !== null && "error" in body) {
      const apiError = body.error as {
        code?: string;
        message?: string;
        details?: ApiErrorDetail[];
      };
      return new ApiClientError(
        apiError.code ?? "API_ERROR",
        apiError.message ?? "Request failed.",
        {
          ...(status === undefined ? {} : { status }),
          ...("requestId" in body && typeof body.requestId === "string"
            ? { requestId: body.requestId }
            : {}),
          ...(apiError.details === undefined ? {} : { details: apiError.details }),
        },
      );
    }
    if (error.code === AxiosError.ERR_CANCELED) {
      return new ApiClientError("REQUEST_CANCELLED", "The request was cancelled.");
    }
    return new ApiClientError(
      "NETWORK_ERROR",
      "The server could not be reached. Check your connection and try again.",
      status === undefined ? {} : { status },
    );
  }
  return new ApiClientError("UNKNOWN_ERROR", "An unexpected error occurred.");
}

export const axiosInstance = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError && error.response?.status === 401) {
      const path = error.config?.url ?? "";
      if (typeof window !== "undefined" && path !== "/auth/login" && path !== "/auth/register") {
        window.dispatchEvent(new Event("auth:unauthorized"));
      }
    }
    return Promise.reject(normalizeApiError(error));
  },
);
