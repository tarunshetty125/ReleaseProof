import { Router } from "express";

type DemoScenario = "healthy" | "wrong-version" | "unhealthy";

const DEMO_SCENARIO_RESPONSES: Record<
  DemoScenario,
  { healthStatus: number; healthState: "ok" | "down"; version: string }
> = {
  healthy: { healthStatus: 200, healthState: "ok", version: "1.4.0" },
  "wrong-version": { healthStatus: 200, healthState: "ok", version: "1.3.0" },
  unhealthy: { healthStatus: 503, healthState: "down", version: "1.4.0" },
};

function resolveScenario(value: string | string[] | undefined): DemoScenario | undefined {
  if (value === "healthy" || value === "wrong-version" || value === "unhealthy") {
    return value;
  }
  return undefined;
}

export function createInternalDemoRouter(): Router {
  const router = Router();

  router.get("/:scenario/health", (request, response, next) => {
    const scenario = resolveScenario(request.params.scenario);
    if (scenario === undefined) {
      next();
      return;
    }

    const entry = DEMO_SCENARIO_RESPONSES[scenario];
    response.status(entry.healthStatus).json({ status: entry.healthState });
  });

  router.get("/:scenario/version", (request, response, next) => {
    const scenario = resolveScenario(request.params.scenario);
    if (scenario === undefined) {
      next();
      return;
    }

    const entry = DEMO_SCENARIO_RESPONSES[scenario];
    response.status(200).json({ version: entry.version });
  });

  return router;
}
