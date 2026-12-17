import { pino, type DestinationStream, type Logger } from "pino";

import type { AppConfig } from "./env.js";

export function createLogger(
  level: AppConfig["LOG_LEVEL"],
  enabled = true,
  destination?: DestinationStream,
): Logger {
  const options = {
    level,
    enabled,
    base: { service: "releaseproof-server" },
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "res.headers.set-cookie",
        "password",
        "passwordHash",
        "configuration",
      ],
      censor: "[Redacted]",
    },
  };

  return destination === undefined ? pino(options) : pino(options, destination);
}
