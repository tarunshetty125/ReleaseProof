import { isPublicIp, parseIpLiteral } from "./target.ip.js";
import { TargetError } from "./target.errors.js";
import type { TargetBase, TargetKind } from "./target.types.js";

function reject(): never {
  throw new TargetError("TARGET_NOT_ALLOWED", "Target URL is not allowed.");
}

function validateRawUrl(value: string): void {
  if (value.length === 0 || value.length > 2048 || value.includes("\\") || /[\r\n]/.test(value))
    reject();
  if (value.includes("?") || value.includes("#")) reject();
  if (/%(?![0-9a-fA-F]{2})/.test(value)) reject();

  let decoded = value;
  for (let index = 0; index < 4; index += 1) {
    if (/%2f|%5c|%2e/i.test(decoded)) reject();
    if (/(?:^|\/)\.\.?(?:\/|$)/.test(decoded)) reject();
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
      if (decoded.includes("?") || decoded.includes("#") || decoded.includes("\\")) reject();
    } catch {
      reject();
    }
  }
}

function validateDomain(hostname: string, kind: TargetKind): void {
  if (hostname.length > 253 || hostname.length === 0) reject();
  if (
    kind === "public" &&
    (hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal"))
  ) {
    reject();
  }
  const labels = hostname.split(".");
  if (
    labels.some(
      (label) =>
        label.length === 0 ||
        label.length > 63 ||
        !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label),
    )
  ) {
    reject();
  }
}

function validatePath(pathname: string): void {
  if (!pathname.startsWith("/") || pathname.includes("//")) reject();
  const segments = pathname.split("/");
  if (segments.some((segment) => segment === "." || segment === "..")) reject();
}

export function parseTargetBaseUrl(value: string, kind: TargetKind): TargetBase {
  validateRawUrl(value);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return reject();
  }

  if (
    url.username.length > 0 ||
    url.password.length > 0 ||
    url.search.length > 0 ||
    url.hash.length > 0
  ) {
    reject();
  }

  const rawAuthority = value.slice(value.indexOf("://") + 3).split(/[/?#]/, 1)[0];
  const literalIp = parseIpLiteral(url.hostname);
  if (literalIp !== null && rawAuthority !== url.host) reject();

  const hostname = literalIp?.address ?? url.hostname.toLowerCase();
  if (literalIp === null) validateDomain(hostname, kind);

  if (kind === "public") {
    if (url.protocol !== "https:" || (url.port !== "" && url.port !== "443")) reject();
    if (literalIp !== null && !isPublicIp(literalIp)) reject();
  } else {
    if (url.protocol !== "http:" || url.port !== "5000") reject();
    if (hostname !== "backend" && hostname !== "localhost") reject();
  }

  validatePath(url.pathname);
  const basePath = url.pathname === "/" ? "/" : url.pathname.replace(/\/$/, "");

  return {
    kind,
    origin: url.origin,
    basePath,
    hostname,
    protocol: url.protocol as "http:" | "https:",
    port: kind === "public" ? 443 : 5000,
    hostHeader: url.host,
  };
}

export function validateRelativeTargetPath(value: string): string {
  if (!value.startsWith("/") || value.startsWith("//")) reject();
  validateRawUrl(value);
  validatePath(value);
  return value;
}

export function joinTargetPath(basePath: string, relativePath: string): string {
  const validated = validateRelativeTargetPath(relativePath);
  if (validated === "/") return basePath;
  const suffix = validated.slice(1);
  return basePath === "/" ? `/${suffix}` : `${basePath}/${suffix}`;
}
