import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { z } from "zod";

import { validateTargetConfiguration } from "../modules/target/target.policy.js";

export const EXAMPLE_JWT_SECRET = "replace-with-a-development-secret-at-least-32-bytes-long";

const booleanEnvironmentValue = z.enum(["true", "false"]).transform((value) => value === "true");

const commaSeparatedValues = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0),
  );

const environmentSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
    APP_ORIGIN: z.url().default("http://localhost:5173"),
    JWT_SECRET: z
      .string()
      .default("")
      .refine((value) => Buffer.byteLength(value, "utf8") >= 32, {
        message: "JWT_SECRET must contain at least 32 UTF-8 bytes.",
      }),
    DEMO_TARGETS_ENABLED: booleanEnvironmentValue.default(false),
    DEMO_TARGET_BASE_URL: z.url().default("http://backend:5000/internal/demo-targets"),
    ALLOWED_PUBLIC_TARGET_BASE_URLS: commaSeparatedValues,
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(1).default(0),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
    AUTH_REGISTER_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(20),
    AUTH_REGISTER_RATE_LIMIT_WINDOW_MS: z.coerce
      .number()
      .int()
      .min(1000)
      .max(86400000)
      .default(3600000),
    AUTH_LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(10),
    AUTH_LOGIN_RATE_LIMIT_WINDOW_MS: z.coerce
      .number()
      .int()
      .min(1000)
      .max(86400000)
      .default(900000),
  })
  .superRefine((config, context) => {
    try {
      validateTargetConfiguration(config);
    } catch {
      context.addIssue({
        code: "custom",
        path: ["ALLOWED_PUBLIC_TARGET_BASE_URLS"],
        message: "Invalid target URL or allowlist configuration.",
      });
    }

    if (config.NODE_ENV !== "production") return;

    if (!config.APP_ORIGIN.startsWith("https://")) {
      context.addIssue({
        code: "custom",
        path: ["APP_ORIGIN"],
        message: "APP_ORIGIN must use HTTPS in production.",
      });
    }

    if (config.TRUST_PROXY_HOPS !== 1) {
      context.addIssue({
        code: "custom",
        path: ["TRUST_PROXY_HOPS"],
        message: "TRUST_PROXY_HOPS must equal 1 in production.",
      });
    }

    if (config.JWT_SECRET === EXAMPLE_JWT_SECRET) {
      context.addIssue({
        code: "custom",
        path: ["JWT_SECRET"],
        message: "The example JWT secret must not be used in production.",
      });
    }
  });

export type AppConfig = z.infer<typeof environmentSchema>;
export type EnvironmentInput = z.input<typeof environmentSchema>;

export function loadEnvironment(source: NodeJS.ProcessEnv = process.env): AppConfig {
  return environmentSchema.parse(source);
}

export function loadLocalEnvironmentFile(path = resolve(process.cwd(), ".env")): void {
  if (existsSync(path)) process.loadEnvFile(path);
}
