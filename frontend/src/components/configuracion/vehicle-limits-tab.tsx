"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth/context";
import { fetchVehiculos, fetchLimites, updateLimites } from "@/lib/vehiculos/api";
import type { LimiteVehiculo, Vehicle } from "@/lib/vehiculos/types";

// ─── Constants ──────────────────────────────────────────────────────────────

const DEFAULT_LIMITS: LimiteVehiculo = {
  max_combustible_mensual: 500,
  max_kilometraje_mensual: 5000,
};

// ─── Component ──────────────────────────────────────────────────────────────

export function VehicleLimitsTab() {
  const { user, tokens } = useAuth();
  const token = tokens?.access ?? null;
  const isOperador = user?.rol === "operador";

  // Vehicle list state
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [vehicleFetchError, setVehicleFetchError] = useState<string | null>(null);

  // Limits form state
  const [fuelValue, setFuelValue] = useState(DEFAULT_LIMITS.max_combustible_mensual);
  const [kmValue, setKmValue] = useState(DEFAULT_LIMITS.max_kilometraje_mensual);
  const [loadingLimits, setLoadingLimits] = useState(false);
  const [limitsFetchError, setLimitsFetchError] = useState<string | null>(null);

  // Save state
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // ─── Load vehicles on mount ───────────────────────────────────────────

  const loadVehicles = useCallback(() => {
    if (!token) return;
    setLoadingVehicles(true);
    setVehicleFetchError(null);

    fetchVehiculos({ token, page_size: 500 })
      .then((res) => {
        const list = res.vehicles;
        setVehicles(list);
        if (list.length > 0) {
          setSelectedVehicleId(list[0].id);
        }
      })
      .catch((err: Error) => {
        setVehicleFetchError(err.message || "Error al cargar vehículos");
      })
      .finally(() => setLoadingVehicles(false));
  }, [token]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  // ─── Load limits when vehicle selection changes ──────────────────────

  const loadLimits = useCallback(
    (vehicleId: number) => {
      if (!token) return;
      setLoadingLimits(true);
      setLimitsFetchError(null);
      setValidationError(null);
      setSaveError(null);
      setSuccessMessage(null);

      fetchLimites(token, vehicleId)
        .then((data) => {
          if (data === null) {
            // 404 — no limits configured, use defaults
            setFuelValue(DEFAULT_LIMITS.max_combustible_mensual);
            setKmValue(DEFAULT_LIMITS.max_kilometraje_mensual);
          } else {
            setFuelValue(data.max_combustible_mensual);
            setKmValue(data.max_kilometraje_mensual);
          }
        })
        .catch((err: Error) => {
          setLimitsFetchError(
            err.message || "Error al obtener límites",
          );
        })
        .finally(() => setLoadingLimits(false));
    },
    [token],
  );

  useEffect(() => {
    if (selectedVehicleId !== null) {
      loadLimits(selectedVehicleId);
    }
  }, [selectedVehicleId, loadLimits]);

  // ─── Handle vehicle selection change ─────────────────────────────────

  function handleVehicleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const id = Number(e.target.value);
    setSelectedVehicleId(id);
  }

  // ─── Client-side validation ──────────────────────────────────────────

  function validate(): boolean {
    setValidationError(null);

    if (fuelValue < 0) {
      setValidationError("El valor debe ser mayor o igual a 0");
      return false;
    }

    if (kmValue < 0) {
      setValidationError("El valor debe ser mayor o igual a 0");
      return false;
    }

    return true;
  }

  // ─── Save handler ────────────────────────────────────────────────────

  async function handleSave() {
    setValidationError(null);
    setSaveError(null);
    setSuccessMessage(null);

    if (!validate()) return;
    if (!token || selectedVehicleId === null) return;

    setSaving(true);

    try {
      await updateLimites(token, selectedVehicleId, {
        max_combustible_mensual: fuelValue,
        max_kilometraje_mensual: kmValue,
      });
      setSuccessMessage("Límites guardados exitosamente");
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      setSaveError(
        apiErr.message || "Error al guardar límites",
      );
    } finally {
      setSaving(false);
    }
  }

  // ─── Loading state ───────────────────────────────────────────────────

  if (loadingVehicles) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-6 w-48 rounded" />
        <div className="skeleton h-10 w-full rounded" />
        <div className="skeleton h-4 w-64 rounded" />
        <div className="skeleton h-4 w-40 rounded" />
      </div>
    );
  }

  // ─── Vehicle fetch error state ───────────────────────────────────────

  if (vehicleFetchError) {
    return (
      <div className="rounded-xl border border-border bg-bg-elevated p-6">
        <p className="text-sm text-rose-200">{vehicleFetchError}</p>
        <button
          onClick={loadVehicles}
          className="mt-3 rounded-lg bg-rose-500/15 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/25 transition-colors"
        >
          Reintentar
        </button>
      </div>
    );
  }

  // ─── Empty fleet state ───────────────────────────────────────────────

  if (vehicles.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-bg-elevated p-8 text-center">
        <p className="text-sm text-text-dim">
          No hay vehículos registrados en la flota.
        </p>
      </div>
    );
  }

  // ─── Limits loading state ────────────────────────────────────────────

  if (loadingLimits) {
    return (
      <div className="space-y-6">
        {/* Vehicle selector card */}
        <div className="rounded-xl border border-border bg-bg-elevated p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
            Seleccionar vehículo
          </h3>
          <select
            value={selectedVehicleId ?? ""}
            onChange={handleVehicleChange}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
            aria-label="Vehículo"
          >
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.plate} — {v.model}
              </option>
            ))}
          </select>
        </div>

        {/* Loading skeleton for limits */}
        <div className="rounded-xl border border-border bg-bg-elevated p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
            Límites mensuales
          </h3>
          <div className="space-y-4">
            <div className="skeleton h-4 w-32 rounded" />
            <div className="skeleton h-10 w-full rounded" />
            <div className="skeleton h-4 w-32 rounded" />
            <div className="skeleton h-10 w-full rounded" />
          </div>
        </div>
      </div>
    );
  }

  // ─── Limits fetch error state ────────────────────────────────────────

  if (limitsFetchError) {
    return (
      <div className="space-y-6">
        {/* Vehicle selector card */}
        <div className="rounded-xl border border-border bg-bg-elevated p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
            Seleccionar vehículo
          </h3>
          <select
            value={selectedVehicleId ?? ""}
            onChange={handleVehicleChange}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
            aria-label="Vehículo"
          >
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.plate} — {v.model}
              </option>
            ))}
          </select>
        </div>

        {/* Error card */}
        <div className="rounded-xl border border-border bg-bg-elevated p-6">
          <p className="text-sm text-rose-200">{limitsFetchError}</p>
          <button
            onClick={() => {
              if (selectedVehicleId !== null) loadLimits(selectedVehicleId);
            }}
            className="mt-3 rounded-lg bg-rose-500/15 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/25 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  // ─── Main content: selector + limits form ────────────────────────────

  return (
    <div className="space-y-6">
      {/* Vehicle Selector Card */}
      <div className="rounded-xl border border-border bg-bg-elevated p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
          Seleccionar vehículo
        </h3>
        <select
          value={selectedVehicleId ?? ""}
          onChange={handleVehicleChange}
          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
          aria-label="Vehículo"
        >
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.plate} — {v.model}
            </option>
          ))}
        </select>
      </div>

      {/* Limits Form Card */}
      <div className="rounded-xl border border-border bg-bg-elevated p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
          Límites mensuales
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-dim">
              Combustible (L)
            </label>
            <input
              type="number"
              value={fuelValue}
              onChange={(e) => {
                setFuelValue(Number(e.target.value));
                setValidationError(null);
                setSaveError(null);
                setSuccessMessage(null);
              }}
              disabled={!isOperador}
              min={0}
              className="w-full rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm text-text-primary placeholder-text-dim outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Combustible (L)"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-dim">
              Kilometraje (km)
            </label>
            <input
              type="number"
              value={kmValue}
              onChange={(e) => {
                setKmValue(Number(e.target.value));
                setValidationError(null);
                setSaveError(null);
                setSuccessMessage(null);
              }}
              disabled={!isOperador}
              min={0}
              className="w-full rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm text-text-primary placeholder-text-dim outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Kilometraje (km)"
            />
          </div>
        </div>

        {/* Validation error */}
        {validationError && (
          <p className="mt-4 text-sm text-rose-400" role="alert">
            {validationError}
          </p>
        )}

        {/* Save error */}
        {saveError && (
          <p className="mt-4 text-sm text-rose-400" role="alert">
            {saveError}
          </p>
        )}

        {/* Success message */}
        {successMessage && (
          <p className="mt-4 text-sm text-emerald-400" role="status">
            {successMessage}
          </p>
        )}

        {/* Guardar button (operador only) */}
        {isOperador && (
          <div className="mt-4">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-medium text-text-primary hover:bg-cyan-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
