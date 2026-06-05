"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, FileText, Loader2, Plus, Check, AlertTriangle } from "lucide-react";
import type {
  Informe,
  EstadoInforme,
  SolicitudExtraccionDetail,
} from "@/lib/informes/types";
import {
  fetchInforme,
  updateInforme,
  completarInforme,
  fetchSolicitudes,
  createSolicitud,
} from "@/lib/informes/api";
import { useAuth } from "@/lib/auth/context";

// ── Constants ────────────────────────────────────────────────────────

const ESTADO_STYLES: Record<string, string> = {
  en_curso: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  completado: "bg-green-500/20 text-green-400 border-green-500/30",
  cancelado: "bg-red-500/20 text-red-400 border-red-500/30",
};

const ESTADO_LABELS: Record<string, string> = {
  en_curso: "En curso",
  completado: "Completado",
  cancelado: "Cancelado",
};

// ── Animation variants (matching modal-layout.tsx pattern) ───────────

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const drawerVariants = {
  hidden: { x: "100%" },
  visible: { x: 0 },
  exit: { x: "100%" },
};

// ── Props ────────────────────────────────────────────────────────────

export interface InformeDetailDrawerProps {
  informe: Informe | null;
  open: boolean;
  onClose: () => void;
  onEstadoChanged?: () => void;
}

// ── Component ────────────────────────────────────────────────────────

export function InformeDetailDrawer({
  informe,
  open,
  onClose,
  onEstadoChanged,
}: InformeDetailDrawerProps) {
  const { tokens } = useAuth();
  const token = tokens?.access ?? null;

  // ── State ──────────────────────────────────────────────────────

  const [detail, setDetail] = useState<Informe | null>(null);
  const [solicitudes, setSolicitudes] = useState<SolicitudExtraccionDetail[]>(
    [],
  );
  const [loading, setLoading] = useState(false);

  // Form
  const [estado, setEstado] = useState<EstadoInforme | "">("");
  const [observaciones, setObservaciones] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Add solicitud
  const [showAddSolicitud, setShowAddSolicitud] = useState(false);
  const [newSolicitudPiezaId, setNewSolicitudPiezaId] = useState<
    number | ""
  >("");
  const [newSolicitudCantidad, setNewSolicitudCantidad] = useState(1);
  const [addingSolicitud, setAddingSolicitud] = useState(false);

  // ── Load detail on open ────────────────────────────────────────

  useEffect(() => {
    if (!open || !informe || !token) return;

    let cancelled = false;

    setLoading(true);
    setSaveSuccess(false);
    setSaveError(null);
    setShowAddSolicitud(false);

    Promise.all([
      fetchInforme(token, informe.id),
      fetchSolicitudes(token, informe.id),
    ])
      .then(([detailData, solicitudesData]) => {
        if (cancelled) return;
        setDetail(detailData);
        setSolicitudes(solicitudesData);
        setEstado(detailData.estado ?? "");
        setObservaciones(detailData.observaciones ?? "");
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(err);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, informe?.id, token]);

  // ── Save handler ───────────────────────────────────────────────

  const handleSave = useCallback(async () => {
    if (!token || !informe) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      if (estado === "completado") {
        const updated = await completarInforme(token, informe.id);
        setDetail(updated);
        setEstado(updated.estado ?? "");
        setObservaciones(updated.observaciones ?? "");
      } else {
        const data: Record<string, string> = {};
        if (estado) data.estado = estado;
        if (observaciones !== detail?.observaciones)
          data.observaciones = observaciones;

        if (Object.keys(data).length === 0) {
          setSaving(false);
          return;
        }

        const updated = await updateInforme(
          token,
          informe.id,
          data as { estado?: EstadoInforme; observaciones?: string },
        );
        setDetail(updated);
        setEstado(updated.estado ?? "");
        setObservaciones(updated.observaciones ?? "");
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
      onEstadoChanged?.();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Error al guardar",
      );
    } finally {
      setSaving(false);
    }
  }, [token, informe, estado, observaciones, detail, onEstadoChanged]);

  // ── Add solicitud handler ──────────────────────────────────────

  const handleAddSolicitud = useCallback(async () => {
    if (!token || !informe || !newSolicitudPiezaId) return;
    setAddingSolicitud(true);
    setSaveError(null);

    try {
      const created = await createSolicitud(token, informe.id, {
        piezas: [
          {
            pieza_id: Number(newSolicitudPiezaId),
            cantidad_solicitada: newSolicitudCantidad,
          },
        ],
      });

      setSolicitudes((prev) => [...prev, created]);
      setShowAddSolicitud(false);
      setNewSolicitudPiezaId("");
      setNewSolicitudCantidad(1);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Error al crear solicitud",
      );
    } finally {
      setAddingSolicitud(false);
    }
  }, [token, informe, newSolicitudPiezaId, newSolicitudCantidad]);

  // ── Close handler with dirty check ─────────────────────────────

  const attemptClose = useCallback(() => {
    const currentEstado = estado || undefined;
    const originalEstado = detail?.estado;
    const isDirty =
      currentEstado !== originalEstado ||
      observaciones !== (detail?.observaciones ?? "");

    if (isDirty) {
      // eslint-disable-next-line no-alert
      const confirmed = window.confirm(
        "Tienes cambios sin guardar. ¿Estás seguro de que deseas cerrar?",
      );
      if (!confirmed) return;
    }
    onClose();
  }, [estado, observaciones, detail, onClose]);

  // ── ESC key handler ────────────────────────────────────────────

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      attemptClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, attemptClose]);

  // ── Body scroll lock ───────────────────────────────────────────

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // ── Helpers ────────────────────────────────────────────────────

  function badgeStyle(estadoValue?: string) {
    return (
      ESTADO_STYLES[estadoValue ?? ""] ||
      "bg-slate-500/20 text-slate-400 border-slate-500/30"
    );
  }

  function badgeLabel(estadoValue?: string) {
    return ESTADO_LABELS[estadoValue ?? ""] || estadoValue || "—";
  }

  // ── Render ─────────────────────────────────────────────────────

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Overlay */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={attemptClose}
          />

          {/* Drawer Panel */}
          <motion.div
            className="relative flex w-full max-w-2xl flex-col bg-background shadow-2xl border-l border-border"
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.3, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-label={
              informe
                ? `Informe #${informe.id}`
                : "Detalle del informe"
            }
            onClick={(e) => e.stopPropagation()}
          >
            {/* ── Header ───────────────────────────────────────── */}
            <div className="flex shrink-0 items-center justify-between border-b border-border-subtle px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-bg-elevated p-2">
                  <FileText className="h-5 w-5 text-text-dim" />
                </div>
                <h2 className="text-lg font-semibold text-text-primary">
                  {loading
                    ? "Cargando..."
                    : informe
                      ? `Informe #${informe.id}`
                      : "Detalle del informe"}
                </h2>
              </div>
              <button
                type="button"
                onClick={attemptClose}
                disabled={saving || addingSolicitud}
                className="rounded-lg p-1.5 text-text-muted transition-all hover:bg-bg-hover hover:text-text-primary"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* ── Body (scrollable) ─────────────────────────────── */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-8 w-8 animate-spin text-text-dim" />
                </div>
              ) : detail ? (
                <div className="space-y-8">
                  {/* ── Section 1: Info Básica ─────────────────── */}
                  <section>
                    <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-dim">
                      Información básica
                    </h3>

                    <div className="glass-card space-y-3 p-4">
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeStyle(detail.estado)}`}
                        >
                          {badgeLabel(detail.estado)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                        <div>
                          <p className="mb-1 text-xs uppercase tracking-wider text-text-dim">
                            Vehículo
                          </p>
                          <p className="font-medium text-text-primary">
                            {detail.vehiculo_matricula
                              ? `${detail.vehiculo_matricula} ${detail.vehiculo_modelo || ""}`
                              : "—"}
                          </p>
                        </div>
                        <div>
                          <p className="mb-1 text-xs uppercase tracking-wider text-text-dim">
                            Técnico
                          </p>
                          <p className="font-medium text-text-primary">
                            {detail.tecnico.username}
                          </p>
                        </div>
                        <div>
                          <p className="mb-1 text-xs uppercase tracking-wider text-text-dim">
                            Fecha de mantenimiento
                          </p>
                          <p className="text-text-primary">
                            {detail.fecha_mantenimiento}
                          </p>
                        </div>
                        <div>
                          <p className="mb-1 text-xs uppercase tracking-wider text-text-dim">
                            Alerta
                          </p>
                          <p className="font-mono text-xs text-text-primary">
                            #{detail.alerta_preventiva}
                          </p>
                        </div>
                      </div>

                      {detail.observaciones && (
                        <div>
                          <p className="mb-1 text-xs uppercase tracking-wider text-text-dim">
                            Observaciones
                          </p>
                          <p className="text-sm text-text-primary">
                            {detail.observaciones}
                          </p>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* ── Section 2: Progreso ────────────────────── */}
                  <section>
                    <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-dim">
                      Progreso
                    </h3>

                    <div className="glass-card space-y-4 p-4">
                      <div>
                        <label
                          htmlFor="drawer-estado"
                          className="mb-2 block text-xs uppercase tracking-wider text-text-dim"
                        >
                          Estado
                        </label>
                        <select
                          id="drawer-estado"
                          value={estado}
                          onChange={(e) =>
                            setEstado(
                              e.target.value as EstadoInforme | "",
                            )
                          }
                          className="w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-sm text-text-primary focus:border-blue-500 focus:outline-none [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
                        >
                          <option value="">Seleccionar estado</option>
                          <option value="en_curso">En curso</option>
                          <option value="completado">Completado</option>
                          <option value="cancelado">Cancelado</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="drawer-observaciones"
                          className="mb-2 block text-xs uppercase tracking-wider text-text-dim"
                        >
                          Observaciones
                        </label>
                        <textarea
                          id="drawer-observaciones"
                          value={observaciones}
                          onChange={(e) => setObservaciones(e.target.value)}
                          rows={3}
                          className="w-full resize-none rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-sm text-text-primary placeholder-text-dim focus:border-blue-500 focus:outline-none"
                          placeholder="Agregar observaciones..."
                        />
                      </div>

                      {saveError && (
                        <div className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          <span>{saveError}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving || !estado}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                          saveSuccess
                            ? "bg-green-500/80 text-white"
                            : "bg-blue-500/80 text-text-primary hover:bg-blue-500"
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        {saving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Guardando...
                          </>
                        ) : saveSuccess ? (
                          <>
                            <Check className="h-4 w-4" />
                            Guardado
                          </>
                        ) : (
                          <>
                            <Check className="h-4 w-4" />
                            Guardar cambios
                          </>
                        )}
                      </button>
                    </div>
                  </section>

                  {/* ── Section 3: Solicitudes ─────────────────── */}
                  <section>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-text-dim">
                        Solicitudes de piezas
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowAddSolicitud(true)}
                        disabled={
                          detail.estado === "completado" ||
                          detail.estado === "cancelado"
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500/20 px-3 py-1.5 text-xs font-medium text-blue-400 transition-all hover:bg-blue-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Agregar solicitud
                      </button>
                    </div>

                    {solicitudes.length === 0 ? (
                      <p className="py-6 text-center text-sm text-text-dim">
                        No hay solicitudes de piezas para este informe.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {solicitudes.map((sol) => (
                          <div
                            key={sol.id}
                            className="glass-card space-y-2 p-4"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-text-primary">
                                Solicitud #{sol.id}
                              </p>
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${badgeStyle(sol.estado)}`}
                              >
                                {badgeLabel(sol.estado)}
                              </span>
                            </div>
                            <p className="text-xs text-text-dim">
                              {sol.fecha_solicitud}
                            </p>
                            {sol.piezas && sol.piezas.length > 0 && (
                              <div className="mt-2 space-y-1">
                                {sol.piezas.map((p, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between rounded-lg bg-bg-elevated px-3 py-1.5 text-xs"
                                  >
                                    <span className="font-medium text-text-primary">
                                      {p.codigo}
                                    </span>
                                    <span className="text-text-dim">
                                      {p.descripcion}
                                    </span>
                                    <span className="font-mono text-text-primary">
                                      x{p.cantidad_solicitada}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Solicitud Form (inline) */}
                    <AnimatePresence>
                      {showAddSolicitud && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 space-y-3 rounded-xl border border-blue-500/30 bg-bg-elevated p-4">
                            <p className="text-sm font-medium text-text-primary">
                              Nueva solicitud de pieza
                            </p>
                            <p className="text-xs text-text-dim">
                              Ingresa el ID de la pieza y la cantidad
                              solicitada.
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="mb-1 block text-xs uppercase tracking-wider text-text-dim">
                                  ID de pieza
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  value={newSolicitudPiezaId}
                                  onChange={(e) =>
                                    setNewSolicitudPiezaId(
                                      e.target.value
                                        ? Number(e.target.value)
                                        : "",
                                    )
                                  }
                                  className="w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-text-primary focus:border-blue-500 focus:outline-none"
                                  placeholder="Ej: 1"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs uppercase tracking-wider text-text-dim">
                                  Cantidad
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  value={newSolicitudCantidad}
                                  onChange={(e) =>
                                    setNewSolicitudCantidad(
                                      Math.max(1, Number(e.target.value)),
                                    )
                                  }
                                  className="w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-text-primary focus:border-blue-500 focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleAddSolicitud}
                                disabled={
                                  addingSolicitud || !newSolicitudPiezaId
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500/80 px-3 py-1.5 text-xs font-medium text-text-primary transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {addingSolicitud ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Creando...
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3.5 w-3.5" />
                                    Crear solicitud
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowAddSolicitud(false)}
                                disabled={addingSolicitud}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-medium text-text-muted transition-all hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </section>
                </div>
              ) : (
                <p className="py-20 text-center text-sm text-text-dim">
                  No se pudo cargar el detalle del informe.
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
