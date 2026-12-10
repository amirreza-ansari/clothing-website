"use client";

import { useEffect, useState } from "react";
import { fetchJson } from "@/lib/http";

type Resource<T> =
  | { key: string; status: "success"; data: T; error: null }
  | { key: string; status: "error"; data: null; error: string };

export function useResource<T>(url: string, validate: (value: unknown) => value is T, initial?: T) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Resource<T> | null>(null);
  const key = `${url}:${attempt}`;

  useEffect(() => {
    if (initial !== undefined) return;
    const controller = new AbortController();
    void fetchJson(url, validate, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, status: "success", data, error: null });
      },
      (error: Error) => {
        if (!controller.signal.aborted) setResult({ key, status: "error", data: null, error: error.message });
      },
    );
    return () => controller.abort();
  }, [url, key, validate, initial]);

  // A changed URL immediately becomes pending; an old response can never replace it.
  const current = result?.key === key ? result : null;
  return {
    data: initial ?? current?.data ?? null,
    error: current?.error ?? null,
    loading: initial === undefined && current === null,
    retry: () => setAttempt((value) => value + 1),
  };
}
