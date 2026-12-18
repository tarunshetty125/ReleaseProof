import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useRunExecution } from "@/hooks/useRunExecution.js";
import { ApiClientError } from "@/api/axios.js";
import * as runApi from "@/api/runs.api.js";
import { testRelease, testRun } from "./helpers/factories.js";

vi.mock("@/api/runs.api.js", () => ({ createRun: vi.fn(), getRun: vi.fn() }));
const configuration = { APP_MODE: "staging", REGION: "ap-south-1", MAX_CONNECTIONS: 25 };

describe("verification execution", () => {
  it("reuses the idempotency key after a network failure and generates a new key for intentional runs", async () => {
    vi.mocked(runApi.createRun)
      .mockRejectedValueOnce(new ApiClientError("NETWORK_ERROR", "Network unavailable"))
      .mockResolvedValueOnce(testRun)
      .mockResolvedValueOnce(testRun);
    const { result } = renderHook(() => useRunExecution(testRelease.id));
    await act(async () => {
      await result.current.start(configuration);
    });
    const firstKey = vi.mocked(runApi.createRun).mock.calls[0]?.[2];
    await act(async () => {
      await result.current.retry(configuration);
    });
    expect(vi.mocked(runApi.createRun).mock.calls[1]?.[2]).toBe(firstKey);
    await act(async () => {
      await result.current.start(configuration);
    });
    expect(vi.mocked(runApi.createRun).mock.calls[2]?.[2]).not.toBe(firstKey);
    expect(runApi.createRun).toHaveBeenCalledTimes(3);
  });

  it("polls a running run until completion", async () => {
    vi.mocked(runApi.createRun).mockResolvedValue({
      ...testRun,
      status: "running",
      verdict: null,
      completedAt: null,
      durationMs: null,
    });
    vi.mocked(runApi.getRun).mockResolvedValue(testRun);
    const { result } = renderHook(() => useRunExecution(testRelease.id));
    await act(async () => {
      await result.current.start(configuration);
    });
    expect(result.current.run?.status).toBe("completed");
    expect(runApi.getRun).toHaveBeenCalledWith(testRun.id);
  });

  it("surfaces an active-run conflict without fabricating a result", async () => {
    vi.mocked(runApi.createRun).mockRejectedValue(
      new ApiClientError("RUN_IN_PROGRESS", "Already running", { status: 409 }),
    );
    const { result } = renderHook(() => useRunExecution(testRelease.id));
    await act(async () => {
      await result.current.start(configuration);
    });
    expect(result.current.error?.code).toBe("RUN_IN_PROGRESS");
    expect(result.current.run).toBeNull();
    expect(runApi.getRun).not.toHaveBeenCalled();
  });
});
