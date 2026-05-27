"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Truck, Fuel, Gauge, Calendar } from "lucide-react";
import { RegistroDiarioForm } from "./daily-record-form";
import { RegistroDiarioList } from "./daily-record-list";
import { ConsumoAlertBadge } from "./consumo-alert-badge";
import { Input } from "@/components/ui/input";
import type { Vehicle } from "@/lib/vehiculos/types";
import type { DailyRecordFormData, DailyRecord, ConsumoMensual, LimiteVehiculo } from "@/lib/vehiculos/types";
import {
  createConsumoDiario,
  fetchDailyRecords,
  fetchConsumoMensual,
  fetchLimites,
  updateLimites,
} from "@/lib/vehiculos/api";

export interface VehiculoDetailModalProps {
  vehicle: Vehicle;
  token: string;
  open: boolean;
  onClose: () => void;
}

function currentYear(): number {
  return new Date().getFullYear();
}

function currentMonth(): number {
  return new Date().getMonth() + 1;
}

function ProgressBar({ value, max, label }: { value: number; max: number | null; label: string }) {
  const effectiveMax = max ?? 0;
  const pct = effectiveMax > 0 ? Math.min((value / effectiveMax) * 100, 100) : 0;
  const isExceeded = effectiveMax > 0 && value > effectiveMax;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-text-muted">
        <span>{label}</span>
        <span>
          {value.toFixed(1)} / {effectiveMax.toFixed(1)}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-bg-elevated overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isExceeded ? "bg-rose-500" : "bg-blue-500"
          }`}
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={effectiveMax}
        />
      </div>
      {isExceeded && (
        <p className="text-xs text-rose-400">
          {label === "Combustible" ? "Límite mensual de combustible excedido" : "Límite mensual de kilometraje excedido"}
        </p>
      )}
    </div>
  );
}

function MonthlySummarySkeleton() {
  return (
    <div className="space-y-3 p-4 rounded-xl bg-bg-elevated border border-border-subtle">
      <div className="skeleton h-4 w-32 rounded" />
      <div className="skeleton h-2 w-full rounded" />
      <div className="skeleton h-2 w-full rounded" />
    </div>
  );
}

export function VehiculoDetailModal({
  vehicle,
  token,
  open,
  onClose,
}: VehiculoDetailModalProps) {
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [recordsPage, setRecordsPage] = useState(1);
  const [recordsTotalPages, setRecordsTotalPages] = useState(1);
  const [recordsLoading, setRecordsLoading] = useState(false);

  const [consumo, setConsumo] = useState<ConsumoMensual | null>(null);
  const [consumoLoading, setConsumoLoading] = useState(false);

  const [limites, setLimites] = useState<LimiteVehiculo | null>(null);
  const [limitesLoading, setLimitesLoading] = useState(false);

  const [editingLimits, setEditingLimits] = useState(false);
  const [maxFuel, setMaxFuel] = useState("");
  const [maxKm, setMaxKm] = useState("");
  const [savingLimits, setSavingLimits] = useState(false);

  // ── Load data ────────────────────────────────────────────────────

  const loadRecords = useCallback(
    async (page: number) => {
      setRecordsLoading(true);
      try {
        const data = await fetchDailyRecords(token, vehicle.id, {
          page,
          page_size: 30,
        });
        setRecords(data.results);
        setRecordsTotalPages(Math.max(1, Math.ceil(data.count / 30)));
      } catch {
        // silently fail — entries section will be empty
        setRecords([]);
      } finally {
        setRecordsLoading(false);
      }
    },
    [token, vehicle.id],
  );

  const loadConsumo = useCallback(async () => {
    setConsumoLoading(true);
    try {
      const data = await fetchConsumoMensual(
        token,
        vehicle.id,
        currentYear(),
        currentMonth(),
      );
      setConsumo(data);
    } catch {
      setConsumo(null);
    } finally {
      setConsumoLoading(false);
    }
  }, [token, vehicle.id]);

  const loadLimites = useCallback(async () => {
    setLimitesLoading(true);
    try {
      const data = await fetchLimites(token, vehicle.id);
      setLimites(data);
      setMaxFuel(String(data.max_combustible_mensual));
      setMaxKm(String(data.max_kilometraje_mensual));
    } catch {
      setLimites(null);
    } finally {
      setLimitesLoading(false);
    }
  }, [token, vehicle.id]);

  useEffect(() => {
    if (!open) return;
    loadRecords(1);
    loadConsumo();
    loadLimites();
  }, [open, loadRecords, loadConsumo, loadLimites]);

  // ── Handlers ─────────────────────────────────────────────────────

  async function handleSaveEntry(
    data: DailyRecordFormData,
  ): Promise<void> {
    await createConsumoDiario(token, vehicle.id, data);
    // Refresh data after successful creation
    await Promise.all([loadRecords(1), loadConsumo()]);
  }

  async function handleSaveLimits() {
    if (!maxFuel || !maxKm) return;
    setSavingLimits(true);
    try {
      const updated = await updateLimites(token, vehicle.id, {
        max_combustible_mensual: Number(maxFuel),
        max_kilometraje_mensual: Number(maxKm),
      });
      setLimites(updated);
      setEditingLimits(false);
      // Refresh consumo to pick up new limits
      await loadConsumo();
    } catch {
      // keep old values
    } finally {
      setSavingLimits(false);
    }
  }

  function handleRecordsPageChange(page: number) {
    setRecordsPage(page);
    loadRecords(page);
  }

  // ── Render ───────────────────────────────────────────────────────

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle de ${vehicle.plate}`}
    >
      <div
        className="w-full max-w-2xl h-full overflow-y-auto border-l border-border bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header ─────────────────────────────────────────────── */}
        <div className="sticky top-0 z-10 bg-background border-b border-border-subtle px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-bg-elevated">
              <Truck className="w-5 h-5 text-text-dim" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-text-primary truncate">
                {vehicle.brand} {vehicle.model}
              </h2>
              <p className="text-sm text-text-muted">{vehicle.plate}</p>
            </div>
            {consumo && (
              <ConsumoAlertBadge
                excedeLimite={consumo.excede_limite}
                message={
                  consumo.excede_limite
                    ? "Consumo excedido"
                    : "Dentro del límite"
                }
              />
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-bg-hover text-text-dim hover:text-text-primary transition-all flex-shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-8">
          {/* ── Entry Form ──────────────────────────────────────── */}
          <RegistroDiarioForm onSave={handleSaveEntry} vehicleId={vehicle.id} />

          {/* ── Monthly Summary ─────────────────────────────────── */}
          <section data-testid="monthly-summary-section">
            <h2 className="text-lg font-semibold text-text-primary mb-4">
              Resumen Mensual
            </h2>

            {consumoLoading ? (
              <MonthlySummarySkeleton />
            ) : consumo ? (
              <div className="space-y-4 p-4 rounded-xl bg-bg-elevated border border-border-subtle">
                <div className="flex items-center gap-2 text-sm text-text-muted mb-2">
                  <Calendar className="w-4 h-4" />
                  <span>{consumo.year_month}</span>
                </div>

                <ProgressBar
                  value={consumo.combustible_total}
                  max={consumo.limite_combustible}
                  label="Combustible"
                />
                <ProgressBar
                  value={consumo.km_total}
                  max={consumo.limite_km}
                  label="Kilometraje"
                />

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="flex items-center gap-2 text-sm text-text-primary">
                    <Fuel className="w-4 h-4 text-accent-blue" />
                    <span>{consumo.combustible_total.toFixed(1)} L</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-text-primary">
                    <Gauge className="w-4 h-4 text-accent-blue" />
                    <span>{consumo.km_total.toLocaleString()} km</span>
                  </div>
                </div>

                {/* ── Limits editor ──────────────────────────────── */}
                <div className="border-t border-border-subtle pt-4 mt-2">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-text-dim uppercase tracking-wider">
                      Límites mensuales
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingLimits) {
                          handleSaveLimits();
                        } else {
                          setEditingLimits(true);
                        }
                      }}
                      className="text-xs text-accent-blue hover:text-blue-300 transition-colors"
                    >
                      {editingLimits ? "Guardar" : "Editar"}
                    </button>
                  </div>

                  {editingLimits ? (
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="Máx. combustible (L)"
                        type="number"
                        variant="premium"
                        min="0"
                        step="0.1"
                        value={maxFuel}
                        onChange={(e) => setMaxFuel(e.target.value)}
                        disabled={savingLimits}
                      />
                      <Input
                        label="Máx. kilometraje (km)"
                        type="number"
                        variant="premium"
                        min="0"
                        step="1"
                        value={maxKm}
                        onChange={(e) => setMaxKm(e.target.value)}
                        disabled={savingLimits}
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="text-text-muted">
                        <span className="block text-xs text-text-dim">Combustible</span>
                        {limitesLoading
                          ? "—"
                          : `${limites?.max_combustible_mensual.toFixed(1) ?? "—"} L`}
                      </div>
                      <div className="text-text-muted">
                        <span className="block text-xs text-text-dim">Kilometraje</span>
                        {limitesLoading
                          ? "—"
                          : `${limites?.max_kilometraje_mensual.toLocaleString() ?? "—"} km`}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-bg-elevated border border-border-subtle">
                <p className="text-sm text-text-muted">
                  No hay datos de consumo para el mes actual.
                </p>
              </div>
            )}
          </section>

          {/* ── Last 30 Entries ──────────────────────────────────── */}
          <RegistroDiarioList
            records={records}
            loading={recordsLoading}
            page={recordsPage}
            totalPages={recordsTotalPages}
            onPageChange={handleRecordsPageChange}
          />
        </div>
      </div>
    </div>
  );
}
