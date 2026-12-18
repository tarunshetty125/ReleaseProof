import type { ConfigurationInput, RunDto } from "@releaseproof/contracts";
import { useCallback, useState } from "react";

import { createRun, getRun } from "@/api/runs.api.js";
import { ApiClientError } from "@/api/axios.js";

const MAX_POLLS = 35;

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function useRunExecution(releaseId: string) {
  const [run, setRun] = useState<RunDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);

  const execute = useCallback(
    async (configuration: ConfigurationInput, retry: boolean) => {
      if (loading) return undefined;
      const key = !retry || idempotencyKey === null ? crypto.randomUUID() : idempotencyKey;
      setIdempotencyKey(key);
      setLoading(true);
      setError(null);
      try {
        let result = await createRun(releaseId, configuration, key);
        for (let attempt = 0; result.status === "running" && attempt < MAX_POLLS; attempt += 1) {
          await delay(1000);
          result = await getRun(result.id);
        }
        if (result.status === "running") {
          setRun(result);
          setError(
            new ApiClientError(
              "RUN_POLLING_TIMEOUT",
              "Verification is taking longer than expected. Refresh to check its status.",
            ),
          );
          return null;
        }
        setRun(result);
        return result;
      } catch (error) {
        setError(
          error instanceof ApiClientError
            ? error
            : new ApiClientError("UNKNOWN_ERROR", "Unable to execute verification."),
        );
        return null;
      } finally {
        setLoading(false);
      }
    },
    [loading, releaseId, idempotencyKey],
  );

  const start = useCallback(
    (configuration: ConfigurationInput) => execute(configuration, false),
    [execute],
  );
  const retry = useCallback(
    (configuration: ConfigurationInput) => execute(configuration, true),
    [execute],
  );

  return { run, loading, error, start, retry, idempotencyKey };
}
