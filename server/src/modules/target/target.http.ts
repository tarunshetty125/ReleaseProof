import http, { type ClientRequest, type IncomingMessage } from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import { checkServerIdentity } from "node:tls";
import { createGunzip, createInflate } from "node:zlib";

import { resolveTargetAddress } from "./target.dns.js";
import { TargetError } from "./target.errors.js";
import { buildTargetRequestUrl } from "./target.policy.js";
import { systemTargetResolver } from "./target.dns.js";
import type {
  TargetBase,
  TargetRequestOptions,
  TargetResponse,
  TargetTransportOptions,
} from "./target.types.js";

const DEFAULT_TIMEOUT_MS = 4000;
const DEFAULT_MAX_BODY_BYTES = 64 * 1024;

function bodyLimitError(): TargetError {
  return new TargetError("TARGET_RESPONSE_TOO_LARGE", "Target response exceeds the 64 KB limit.");
}

function readResponseBody(
  response: IncomingMessage,
  request: ClientRequest,
  maxBodyBytes: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let rawBytes = 0;
    let decodedBytes = 0;
    const chunks: Buffer[] = [];
    const encodingHeader = response.headers["content-encoding"];
    const encoding =
      (Array.isArray(encodingHeader) ? encodingHeader[0] : encodingHeader)?.toLowerCase() ??
      "identity";

    const fail = (error: TargetError) => {
      if (settled) return;
      settled = true;
      response.destroy();
      request.destroy();
      reject(error);
    };

    if (!["identity", "gzip", "deflate"].includes(encoding)) {
      fail(
        new TargetError("TARGET_CONTENT_ENCODING", "Target response compression is unsupported."),
      );
      return;
    }

    response.on("data", (chunk: Buffer) => {
      rawBytes += chunk.length;
      if (rawBytes > maxBodyBytes) fail(bodyLimitError());
    });
    response.on("error", () =>
      fail(new TargetError("TARGET_NETWORK_ERROR", "Target response stream failed.")),
    );

    const decoded =
      encoding === "gzip"
        ? response.pipe(createGunzip())
        : encoding === "deflate"
          ? response.pipe(createInflate())
          : response;
    decoded.on("data", (chunk: Buffer) => {
      decodedBytes += chunk.length;
      if (decodedBytes > maxBodyBytes) {
        fail(bodyLimitError());
        return;
      }
      chunks.push(chunk);
    });
    decoded.on("error", () =>
      fail(new TargetError("TARGET_NETWORK_ERROR", "Target response decoding failed.")),
    );
    decoded.on("end", () => {
      if (!settled) {
        settled = true;
        resolve(Buffer.concat(chunks, decodedBytes));
      }
    });
  });
}

function isTlsError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = "code" in error && typeof error.code === "string" ? error.code : "";
  return (
    code.startsWith("ERR_TLS") ||
    code.includes("CERT") ||
    code.includes("SSL") ||
    /certificate|tls|ssl/i.test(error.message)
  );
}

export async function requestTarget(options: TargetRequestOptions): Promise<TargetResponse> {
  const target = buildTargetRequestUrl(options.baseUrl, options.path, options.policy);
  return executeTargetRequest(target, options);
}

export async function executeTargetRequest(
  target: TargetBase,
  options: TargetTransportOptions,
): Promise<TargetResponse> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBodyBytes = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
  const resolver = options.resolver ?? systemTargetResolver;

  return new Promise<TargetResponse>((resolve, reject) => {
    let settled = false;
    let request: ClientRequest | undefined;

    const fail = (error: TargetError) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      request?.destroy();
      reject(error);
    };
    const succeed = (value: TargetResponse) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => {
      fail(new TargetError("TARGET_TIMEOUT", "Target request exceeded the configured deadline."));
    }, timeoutMs);

    void (async () => {
      const resolved = await resolveTargetAddress(target, resolver);
      if (settled) return;

      const pinLookup: LookupFunction = (_hostname, _options, callback) => {
        callback(null, resolved.address, resolved.family);
      };
      const requestOptions: https.RequestOptions = {
        protocol: resolved.protocol,
        hostname: resolved.address,
        port: resolved.port,
        path: resolved.basePath,
        method: "GET",
        agent: false,
        lookup: pinLookup,
        headers: {
          Host: resolved.hostHeader,
          Accept: "application/json",
          "Accept-Encoding": "gzip, deflate",
          "User-Agent": "ReleaseProof/1.0",
          Connection: "close",
        },
        ...(resolved.protocol === "https:"
          ? {
              servername: resolved.hostname,
              rejectUnauthorized: true,
              checkServerIdentity: (
                _hostname: string,
                certificate: Parameters<typeof checkServerIdentity>[1],
              ) => checkServerIdentity(resolved.hostname, certificate),
              ...(options.ca === undefined ? {} : { ca: options.ca }),
            }
          : {}),
      };

      const transport = resolved.protocol === "https:" ? https : http;
      request = transport.request(requestOptions, (response) => {
        const statusCode = response.statusCode ?? 0;
        if (statusCode >= 300 && statusCode < 400 && options.allowRedirectResponse !== true) {
          response.resume();
          fail(new TargetError("TARGET_REDIRECT", "Target redirects are not followed."));
          return;
        }

        const activeRequest = request;
        if (activeRequest === undefined) {
          response.destroy();
          fail(new TargetError("TARGET_NETWORK_ERROR", "Target request was not initialized."));
          return;
        }

        void readResponseBody(response, activeRequest, maxBodyBytes).then(
          (body) => succeed({ statusCode, headers: response.headers, body }),
          fail,
        );
      });
      request.on("error", (error: unknown) => {
        if (error instanceof TargetError) {
          fail(error);
        } else if (resolved.protocol === "https:" && isTlsError(error)) {
          fail(new TargetError("TARGET_TLS_FAILED", "Target TLS verification failed."));
        } else {
          fail(new TargetError("TARGET_NETWORK_ERROR", "Target network request failed."));
        }
      });
      request.end();
    })().catch((error: unknown) => {
      if (error instanceof TargetError) fail(error);
      else fail(new TargetError("TARGET_NETWORK_ERROR", "Target request failed."));
    });
  });
}
