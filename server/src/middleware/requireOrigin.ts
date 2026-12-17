import type { Request, RequestHandler } from "express";

import { ApiError } from "../utils/ApiError.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function hasRequestBody(request: Request): boolean {
  const contentLength = request.headers["content-length"];
  return (
    request.headers["transfer-encoding"] !== undefined ||
    (contentLength !== undefined && contentLength !== "0")
  );
}

export function requireOrigin(applicationOrigin: string): RequestHandler {
  return (request, _response, next) => {
    if (!MUTATING_METHODS.has(request.method)) {
      next();
      return;
    }

    const fetchSite = request.headers["sec-fetch-site"];
    const invalidFetchSite = fetchSite !== undefined && fetchSite !== "same-origin";

    if (request.headers.origin !== applicationOrigin || invalidFetchSite) {
      next(new ApiError(403, "ORIGIN_REJECTED", "Request origin is not allowed."));
      return;
    }

    if (hasRequestBody(request) && !request.is("application/json")) {
      next(new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "JSON request bodies are required."));
      return;
    }

    next();
  };
}
