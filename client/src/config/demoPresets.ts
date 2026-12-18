import type { ReleaseTarget } from "@releaseproof/contracts";

const demoOrigin = (
  import.meta.env.VITE_DEMO_TARGET_BASE_URL ?? "http://backend:5000/internal/demo-targets"
).replace(/\/$/, "");
const demoTarget = (scenario: string) => `${demoOrigin}/${scenario}`;
export interface DemoPreset {
  id: string;
  label: string;
  description: string;
  version: string;
  target: ReleaseTarget;
  requiredConfigKeys: string[];
}

export const demoPresets: DemoPreset[] = [
  {
    id: "healthy",
    label: "Healthy target",
    description: "Local demo configuration for passing health and version checks.",
    version: "1.4.0",
    target: {
      baseUrl: demoTarget("healthy"),
      healthPath: "/health",
      expectedHealthStatus: 200,
      versionPath: "/version",
      versionField: "version",
    },
    requiredConfigKeys: ["APP_MODE", "REGION", "MAX_CONNECTIONS"],
  },
  {
    id: "wrong-version",
    label: "Wrong-version target",
    description: "Local demo configuration for a version-contract failure.",
    version: "1.4.0",
    target: {
      baseUrl: demoTarget("wrong-version"),
      healthPath: "/health",
      expectedHealthStatus: 200,
      versionPath: "/version",
      versionField: "version",
    },
    requiredConfigKeys: ["APP_MODE", "REGION", "MAX_CONNECTIONS"],
  },
  {
    id: "unhealthy",
    label: "Unhealthy target",
    description: "Local demo configuration for an HTTP health failure.",
    version: "1.4.0",
    target: {
      baseUrl: demoTarget("unhealthy"),
      healthPath: "/health",
      expectedHealthStatus: 200,
      versionPath: "/version",
      versionField: "version",
    },
    requiredConfigKeys: ["APP_MODE", "REGION", "MAX_CONNECTIONS"],
  },
];
