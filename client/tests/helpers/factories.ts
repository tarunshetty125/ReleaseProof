import type { ReleaseDto, RunDto, ServiceDto, UserDto } from "@releaseproof/contracts";

export const testUser: UserDto = {
  id: "665000000000000000000001",
  name: "Demo User",
  email: "demo@releaseproof.local",
};

export const testService: ServiceDto = {
  id: "665000000000000000000010",
  name: "Billing API",
  description: "Demo billing service",
  createdAt: "2026-12-17T08:05:00.000Z",
  updatedAt: "2026-12-17T08:05:00.000Z",
};

export const testRelease: ReleaseDto = {
  id: "665000000000000000000020",
  service: { id: testService.id, name: testService.name },
  version: "1.4.0",
  environment: "staging",
  target: {
    baseUrl: "http://backend:5000/internal/demo-targets/healthy",
    healthPath: "/health",
    expectedHealthStatus: 200,
    versionPath: "/version",
    versionField: "version",
  },
  requiredConfigKeys: ["APP_MODE", "REGION", "MAX_CONNECTIONS"],
  verificationStatus: "unverified",
  latestRun: null,
  createdAt: "2026-12-17T08:10:00.000Z",
  updatedAt: "2026-12-17T08:10:00.000Z",
};

export const testRun: RunDto = {
  id: "665000000000000000000030",
  release: testRelease.id,
  status: "completed",
  verdict: "passed",
  releaseSnapshot: {
    releaseId: testRelease.id,
    serviceId: testService.id,
    version: testRelease.version,
    environment: testRelease.environment,
    target: testRelease.target,
    requiredConfigKeys: testRelease.requiredConfigKeys,
  },
  checks: [
    {
      type: "health",
      status: "passed",
      code: "HEALTH_OK",
      message: "Health endpoint returned the expected status.",
      durationMs: 10,
      http: { expectedStatus: 200, actualStatus: 200 },
    },
    {
      type: "version",
      status: "passed",
      code: "VERSION_OK",
      message: "Deployed version matches the release.",
      durationMs: 10,
      version: { field: "version", expected: "1.4.0", actual: "1.4.0" },
    },
    {
      type: "configuration",
      status: "passed",
      code: "CONFIGURATION_OK",
      message: "All required configuration keys are valid.",
      durationMs: 0,
      configuration: { requiredKeys: testRelease.requiredConfigKeys, findings: [] },
    },
  ],
  summary: { total: 3, passed: 3, failed: 0, error: 0, pending: 0 },
  startedAt: "2026-12-17T08:20:00.000Z",
  completedAt: "2026-12-17T08:20:00.025Z",
  durationMs: 25,
};
