import { randomUUID } from "node:crypto";

import { uuidSchema } from "@releaseproof/contracts";
import type { RequestHandler } from "express";
import type { Logger } from "pino";
import { pinoHttp } from "pino-http";

export function createRequestContext(logger: Logger): RequestHandler {
  return pinoHttp({
    logger,
    genReqId(request, response) {
      const header = request.headers["x-request-id"];
      const candidate = typeof header === "string" ? header : undefined;
      const parsed = candidate === undefined ? undefined : uuidSchema.safeParse(candidate);
      const requestId = parsed?.success ? parsed.data : randomUUID();
      response.setHeader("X-Request-Id", requestId);
      return requestId;
    },
    customProps(request) {
      return { requestId: request.id };
    },
    redact: {
      paths: ["req.headers.authorization", "req.headers.cookie", "res.headers.set-cookie"],
      censor: "[Redacted]",
    },
  });
}
