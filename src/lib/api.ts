"use client";

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Erro de campo vindo do 422 do Zod. */
export type FieldIssue = { campo: string; mensagem: string };

export function fieldIssues(error: unknown): FieldIssue[] {
  if (error instanceof ApiError && Array.isArray(error.details)) return error.details as FieldIssue[];
  return [];
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Não foi possível concluir a operação.";
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, { cache: "no-store", ...init, headers });
  if (response.status === 204) return undefined as T;

  const raw = await response.text();
  let body: unknown = null;
  if (raw) {
    try {
      body = JSON.parse(raw);
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const data = body as { erro?: string; detalhes?: unknown } | null;
    throw new ApiError(data?.erro ?? `Falha na requisição (${response.status}).`, response.status, data?.detalhes);
  }

  return body as T;
}

export type ApiState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
  refetch: () => void;
  setData: Dispatch<SetStateAction<T | null>>;
};

/** GET reativo com recarga manual. Path nulo desliga a busca. */
export function useApi<T>(path: string | null): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    apiFetch<T>(path, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(errorMessage(cause));
        setLoading(false);
      });

    return () => controller.abort();
  }, [path, tick]);

  const refetch = useCallback(() => setTick((value) => value + 1), []);

  return { data, error, loading, refetch, setData };
}
