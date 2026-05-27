"use client";

import { useState, useEffect } from "react";
import type { EconomicoUser } from "@/lib/piezas/types";

export interface EconomicoSelectProps {
  token: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function EconomicoSelect({
  token,
  value,
  onChange,
  disabled = false,
}: EconomicoSelectProps) {
  const [economicos, setEconomicos] = useState<EconomicoUser[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setFetching(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/api/economicos/`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Error al cargar económicos");
        }

        const data = await response.json();
        if (!cancelled) {
          setEconomicos(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Error al cargar económicos",
          );
        }
      } finally {
        if (!cancelled) {
          setFetching(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <select
      id="economico"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
      disabled={disabled || fetching || economicos.length === 0}
      className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-4 text-sm
        focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
        hover:border-border transition-all duration-300
        disabled:opacity-50 disabled:cursor-not-allowed
        [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
    >
      <option value="">
        {fetching
          ? "Cargando económicos..."
          : error
            ? "Error al cargar"
            : economicos.length === 0
              ? "No hay económicos disponibles"
              : "Seleccione un económico"}
      </option>
      {economicos.map((eco) => (
        <option key={eco.id} value={eco.id}>
          {eco.username} ({eco.first_name} {eco.last_name})
        </option>
      ))}
    </select>
  );
}
