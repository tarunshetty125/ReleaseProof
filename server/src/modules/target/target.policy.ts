import type { AppConfig } from "../../config/env.js";
import { TargetError } from "./target.errors.js";
import { joinTargetPath, parseTargetBaseUrl, validateRelativeTargetPath } from "./target.url.js";
import type { TargetBase, TargetPolicy } from "./target.types.js";

export const DEMO_SCENARIOS = ["healthy", "wrong-version", "unhealthy"] as const;

function pathWithin(path: string, base: string): boolean {
  return base === "/" || path === base || path.startsWith(`${base}/`);
}

export function createTargetPolicy(config: AppConfig): TargetPolicy {
  const demo = config.DEMO_TARGETS_ENABLED
    ? parseTargetBaseUrl(config.DEMO_TARGET_BASE_URL, "demo")
    : undefined;
  if (demo !== undefined && demo.basePath !== "/internal/demo-targets") {
    throw new TargetError("TARGET_NOT_ALLOWED", "Demo target base URL is not allowed.");
  }

  return {
    ...(demo === undefined ? {} : { demo }),
    publicBases: config.ALLOWED_PUBLIC_TARGET_BASE_URLS.map((entry) =>
      parseTargetBaseUrl(entry, "public"),
    ),
  };
}

export function validateTargetConfiguration(config: AppConfig): void {
  createTargetPolicy(config);
}

function matchTarget(
  value: string,
  policy: TargetPolicy,
  requireScenarioRoot: boolean,
): TargetBase {
  const isHttp = value.toLowerCase().startsWith("http:");
  const candidate = parseTargetBaseUrl(value, isHttp ? "demo" : "public");

  if (candidate.kind === "demo") {
    if (policy.demo === undefined || candidate.origin !== policy.demo.origin) {
      throw new TargetError("TARGET_NOT_ALLOWED", "Target is not within the demo allowlist.");
    }

    const scenarioRoot = DEMO_SCENARIOS.find(
      (scenario) => candidate.basePath === `${policy.demo?.basePath}/${scenario}`,
    );
    const matchingScenario = requireScenarioRoot
      ? scenarioRoot !== undefined
      : DEMO_SCENARIOS.some((scenario) =>
          pathWithin(candidate.basePath, `${policy.demo?.basePath}/${scenario}`),
        );

    if (!matchingScenario)
      throw new TargetError("TARGET_NOT_ALLOWED", "Demo scenario is not allowed.");
    return { ...candidate, basePath: candidate.basePath };
  }

  const base = policy.publicBases.find(
    (entry) => candidate.origin === entry.origin && pathWithin(candidate.basePath, entry.basePath),
  );
  if (base === undefined)
    throw new TargetError("TARGET_NOT_ALLOWED", "Target is not within an allowed base URL.");
  return { ...candidate, basePath: candidate.basePath };
}

export function validateReleaseTarget(
  target: { baseUrl: string; healthPath?: string; versionPath?: string },
  policy: TargetPolicy,
): TargetBase {
  if (target.healthPath !== undefined) validateRelativeTargetPath(target.healthPath);
  if (target.versionPath !== undefined) validateRelativeTargetPath(target.versionPath);
  return matchTarget(target.baseUrl, policy, true);
}

export function buildTargetRequestUrl(
  baseUrl: string,
  path: string,
  policy: TargetPolicy,
): TargetBase {
  const releaseBase = validateReleaseTarget({ baseUrl }, policy);
  const finalPath = joinTargetPath(releaseBase.basePath, path);
  const withFinalPath = new URL(`${releaseBase.origin}${finalPath}`);
  return matchTarget(withFinalPath.toString(), policy, false);
}
