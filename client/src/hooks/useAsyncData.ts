import { useEffect, useRef, useState, type DependencyList } from "react";

import { ApiClientError } from "@/api/axios.js";

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: ApiClientError | null;
}

export function useAsyncData<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  dependencies: DependencyList,
) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, loading: true, error: null });
  const generation = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const loaderRef = useRef(loader);

  const dependencyKey = dependencies
    .map((dependency) => {
      if (dependency === undefined) return "undefined";
      if (dependency === null) return "null";
      if (typeof dependency === "object") return JSON.stringify(dependency);
      return String(dependency);
    })
    .join("|");

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  const load = async () => {
    const current = ++generation.current;
    controller.current?.abort();
    const active = new AbortController();
    controller.current = active;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    try {
      const data = await loaderRef.current(active.signal);
      if (current === generation.current) setState({ data, loading: false, error: null });
    } catch (error) {
      if (current !== generation.current) return;
      const normalized =
        error instanceof ApiClientError
          ? error
          : new ApiClientError("UNKNOWN_ERROR", "An unexpected error occurred.");
      if (normalized.code !== "REQUEST_CANCELLED")
        setState({ data: null, loading: false, error: normalized });
    }
  };

  useEffect(() => {
    const current = ++generation.current;
    const active = new AbortController();
    controller.current = active;
    Promise.resolve().then(async () => {
      setState((previous) => ({ ...previous, loading: true, error: null }));
      try {
        const data = await loaderRef.current(active.signal);
        if (current === generation.current) setState({ data, loading: false, error: null });
      } catch (error) {
        if (current !== generation.current) return;
        const normalized =
          error instanceof ApiClientError
            ? error
            : new ApiClientError("UNKNOWN_ERROR", "An unexpected error occurred.");
        if (normalized.code !== "REQUEST_CANCELLED")
          setState({ data: null, loading: false, error: normalized });
      }
    });
    return () => {
      generation.current += 1;
      active.abort();
    };
  }, [dependencyKey]);

  return { ...state, refetch: load };
}
