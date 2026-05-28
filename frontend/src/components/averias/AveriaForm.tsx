"use client";

import { useState, useEffect, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { createAveria } from "@/lib/averias/api";
import { URGENCIA_LABELS } from "@/lib/averias/types";
import type { NivelUrgencia } from "@/lib/averias/types";

export interface AveriaFormProps {
  token: string;
  onSave: () => void;
  /** Optional callback fired when saving state changes (for modal loading guard — M-LAYOUT-18) */
  onSavingChange?: (saving: boolean) => void;
}

interface VehiculoOption {
  id: number;
  matricula: string;
  modelo: string;
}

type VehiculoResult = { id: number; matricula: string; modelo: string };

/**
 * AveriaForm
 *
 * Extracted from /reportes-averias/nuevo/page.tsx (M-LAYOUT-15).
 * Reusable form that preserves existing Zod-like validation (M-LAYOUT-17).
 * Fetches vehicle list on mount for the dropdown.
 * Calls createAveria on submit, then calls onSave on success (M-LAYOUT-16).
 * Server errors display inline.
 */
export function AveriaForm({ token, onSave, onSavingChange }: AveriaFormProps) {
  const [vehiculos, setVehiculos] = useState<VehiculoOption[]>([]);
  const [loadingVehiculos, setLoadingVehiculos] = useState(true);

  const [vehiculo, setVehiculo] = useState("");
  const [nivelUrgencia, setNivelUrgencia] = useState<NivelUrgencia | "">("");
  const [descripcion, setDescripcion] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Fetch vehicles for the dropdown ──────────────────────────

  useEffect(() => {
    const API_URL =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    fetch(`${API_URL}/api/vehiculos/`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setVehiculos(
          (data.results || []).map((v: VehiculoResult) => ({
            id: v.id,
            matricula: v.matricula,
            modelo: v.modelo,
          })),
        );
        setLoadingVehiculos(false);
      })
      .catch(() => {
        setLoadingVehiculos(false);
      });
  }, [token]);

  // ── Submit ────────────────────────────────────────────────────

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!vehiculo || !nivelUrgencia) {
      setError("Vehículo y nivel de urgencia son obligatorios.");
      return;
    }

    setSaving(true);
    onSavingChange?.(true);
    setError(null);

    try {
      await createAveria(
        {
          vehiculo: Number(vehiculo),
          nivel_urgencia: nivelUrgencia as NivelUrgencia,
          descripcion: descripcion || undefined,
        },
        token,
      );
      onSave();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Error al crear el reporte de avería";
      setError(message);
    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Select
        label="Vehículo *"
        id="vehiculo"
        value={vehiculo}
        onChange={(e) => setVehiculo(e.target.value)}
        error={!vehiculo && error ? "Selecciona un vehículo" : undefined}
      >
        <option value="">
          {loadingVehiculos
            ? "Cargando vehículos..."
            : "Seleccionar vehículo"}
        </option>
        {vehiculos.map((v) => (
          <option key={v.id} value={v.id}>
            {v.matricula} — {v.modelo}
          </option>
        ))}
      </Select>

      <Select
        label="Nivel de Urgencia *"
        id="nivel_urgencia"
        value={nivelUrgencia}
        onChange={(e) =>
          setNivelUrgencia(e.target.value as NivelUrgencia)
        }
        error={
          !nivelUrgencia && error
            ? "Selecciona un nivel de urgencia"
            : undefined
        }
      >
        <option value="">Seleccionar urgencia</option>
        {(
          Object.entries(URGENCIA_LABELS) as [NivelUrgencia, string][]
        ).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>

      <Input
        label="Descripción"
        id="descripcion"
        placeholder="Describe la avería (opcional)"
        value={descripcion}
        onChange={(e) => setDescripcion(e.target.value)}
      />

      {error && (
        <div
          data-testid="modal-error"
          className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-sm text-rose-200"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          variant="gradient"
          disabled={saving}
        >
          {saving ? "Creando..." : "Reportar Avería"}
        </Button>
      </div>
    </form>
  );
}
