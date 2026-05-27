"use client";

import { useState, useEffect, useCallback } from "react";
import { fetchDashboard, fetchReliability } from "./api";
import type { DashboardData, DashboardApiError, ReliabilityData } from "./types";

export interface UseDashboardReturn {
  data: DashboardData | null;
  loading: boolean;
  error: DashboardApiError | null;
  refetch: () => void;
}

export function useDashboard(token: string | null): UseDashboardReturn {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<DashboardApiError | null>(null);
  const [fetchId, setFetchId] = useState(0);

  const refetch = useCallback(() => {
    setFetchId((id) => id + 1);
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError({ message: "No hay sesión activa", status: 401 });
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchDashboard(token)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: DashboardApiError) => {
        if (!cancelled) {
          setError(err);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, fetchId]);

  // Listen for dashboard:refresh CustomEvent to trigger re-fetch
  useEffect(() => {
    const handler = () => {
      setFetchId((id) => id + 1);
    };
    window.addEventListener("dashboard:refresh", handler);
    return () => {
      window.removeEventListener("dashboard:refresh", handler);
    };
  }, []);

  return { data, loading, error, refetch };
}

export interface UseReliabilityReturn {
  data: ReliabilityData | null;
  loading: boolean;
  error: DashboardApiError | null;
  refetch: () => void;
}

export function useReliability(token: string | null): UseReliabilityReturn {
  const [data, setData] = useState<ReliabilityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<DashboardApiError | null>(null);
  const [fetchId, setFetchId] = useState(0);

  const refetch = useCallback(() => {
    setFetchId((id) => id + 1);
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError({ message: "No hay sesión activa", status: 401 });
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchReliability(token)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: DashboardApiError) => {
        if (!cancelled) {
          setError(err);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, fetchId]);

  // Listen for dashboard:refresh CustomEvent to trigger re-fetch
  useEffect(() => {
    const handler = () => {
      setFetchId((id) => id + 1);
    };
    window.addEventListener("dashboard:refresh", handler);
    return () => {
      window.removeEventListener("dashboard:refresh", handler);
    };
  }, []);

  return { data, loading, error, refetch };
}
