import type { IncomingHttpHeaders } from "node:http";

export type TargetKind = "public" | "demo";

export interface TargetBase {
  kind: TargetKind;
  origin: string;
  basePath: string;
  hostname: string;
  protocol: "http:" | "https:";
  port: number;
  hostHeader: string;
}

export interface TargetPolicy {
  demo?: TargetBase;
  publicBases: readonly TargetBase[];
}

export interface TargetResolver {
  resolve(hostname: string): Promise<readonly string[]>;
}

export interface TargetTransportOptions {
  resolver?: TargetResolver;
  timeoutMs?: number;
  maxBodyBytes?: number;
  ca?: string | Buffer;
  /** Health checks only: inspect a redirect response without following Location. */
  allowRedirectResponse?: boolean;
}

export interface TargetResponse {
  statusCode: number;
  headers: IncomingHttpHeaders;
  body: Buffer;
}

export interface TargetRequestOptions extends TargetTransportOptions {
  baseUrl: string;
  path: string;
  policy: TargetPolicy;
}
