"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle, Loader2, Plus, X } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import { fetchAlertas } from "@/lib/alertas/api";
import { fetchPiezas } from "@/lib/piezas/api";
import { createInforme } from "@/lib/informes/api";
import { canManage } from "@/components/auth/route-guard";
import type { Alerta } from "@/lib/alertas/types";
import type { Pieza } from "@/lib/piezas/types";
import type { NavItem } from "@/components/dashboard/sidebar";

const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  {
    label: "Reportes de averías",
    icon: "AlertTriangle",
    href: "/reportes-averias",
  },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
];

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      className="mb-6 flex items-center gap-3 rounded-xl border border-border bg-bg-elevated px-4 py-3
        text-sm text-red-400"
    >
      <AlertTriangle className="h-5 w-5 shrink-0" />
      <span className="flex-1">{message}</span>
    </div>
  );
}

function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3
        text-sm text-green-400"
    >
      <CheckCircle className="h-5 w-5 shrink-0" />
      <span className="flex-1">{message}</span>
    </div>
  );
}

export default function NuevoInformePage() {
  const router = useRouter();
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;
  const canCreate =
    canManage(user?.rol ?? "", ["tecnico", "director"]);

  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loadingAlertas, setLoadingAlertas] = useState(true);
  const [alertasError, setAlertasError] = useState<string | null>(null);

  const [alertaId, setAlertaId] = useState("");
  const [fechaMantenimiento, setFechaMantenimiento] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const [piezas, setPiezas] = useState<Pieza[]>([]);
  const [loadingPiezas, setLoadingPiezas] = useState(true);
  const [selectedPiezaId, setSelectedPiezaId] = useState("");
  const [cantidadSolicitada, setCantidadSolicitada] = useState("1");
  const [solicitudItems, setSolicitudItems] = useState<
    { pieza_id: number; codigo: string; descripcion: string; cantidad_solicitada: number }[]
  >([]);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const loadAlertas = useCallback(() => {
    if (!token) return;
    setLoadingAlertas(true);
    setAlertasError(null);
    fetchAlertas({ token, estado: "pendiente" })
      .then((data) => {
        setAlertas(data.alertas);
        setLoadingAlertas(false);
      })
      .catch((err: Error) => {
        setAlertasError(err.message);
        setLoadingAlertas(false);
      });
  }, [token]);

  const loadPiezas = useCallback(() => {
    if (!token) return;
    setLoadingPiezas(true);
    fetchPiezas({ token })
      .then((data) => {
        setPiezas(data.piezas);
        setLoadingPiezas(false);
      })
      .catch(() => {
        setLoadingPiezas(false);
      });
  }, [token]);

  useEffect(() => {
    loadAlertas();
  }, [loadAlertas]);

  useEffect(() => {
    loadPiezas();
  }, [loadPiezas]);

  function handleAgregarPieza() {
    if (!selectedPiezaId || !cantidadSolicitada) return;
    const piezaId = Number(selectedPiezaId);
    const cantidad = Number(cantidadSolicitada);
    if (cantidad < 1) return;
    const pieza = piezas.find((p) => p.id === piezaId);
    if (!pieza) return;
    if (solicitudItems.some((item) => item.pieza_id === piezaId)) return;

    setSolicitudItems((prev) => [
      ...prev,
      {
        pieza_id: piezaId,
        codigo: pieza.codigo,
        descripcion: pieza.descripcion,
        cantidad_solicitada: cantidad,
      },
    ]);
    setSelectedPiezaId("");
    setCantidadSolicitada("1");
  }

  function handleQuitarPieza(piezaId: number) {
    setSolicitudItems((prev) => prev.filter((item) => item.pieza_id !== piezaId));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !alertaId) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload: {
        observaciones: string;
        fecha_mantenimiento: string;
        solicitud_extraccion?: { piezas: { pieza_id: number; cantidad_solicitada: number }[] };
      } = {
        observaciones,
        fecha_mantenimiento: fechaMantenimiento,
      };

      if (solicitudItems.length > 0) {
        payload.solicitud_extraccion = {
          piezas: solicitudItems.map((item) => ({
            pieza_id: item.pieza_id,
            cantidad_solicitada: item.cantidad_solicitada,
          })),
        };
      }

      await createInforme(token, Number(alertaId), payload);

      setSubmitSuccess(true);
      router.push("/mantenimientos");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Error al crear el informe",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Shell
      navItems={navItems}
      activeItem="/mantenimientos"
      userRol={user?.rol}
    >
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">
          Nuevo Informe de Mantenimiento
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Crea un informe de mantenimiento a partir de una alerta preventiva
          pendiente.
        </p>
      </div>

      {submitSuccess && (
        <SuccessBanner message="Informe creado correctamente. Redirigiendo..." />
      )}

      {submitError && <ErrorBanner message={submitError} />}

      {alertasError && <ErrorBanner message={alertasError} />}

      {!canCreate && !submitSuccess && (
        <ErrorBanner message="Solo los técnicos y directores pueden crear informes de mantenimiento." />
      )}

      <form
        onSubmit={handleSubmit}
        className="max-w-2xl space-y-6 rounded-xl border border-border-subtle bg-bg-elevated p-6"
      >
        {/* Alerta select */}
        <div className="space-y-2">
          <label
            htmlFor="alerta"
            className="block text-sm font-medium text-text-muted"
          >
            Alerta Preventiva
          </label>
          {loadingAlertas ? (
            <div className="flex items-center gap-2 text-sm text-text-dim">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando alertas...
            </div>
          ) : (
            <select
              id="alerta"
              aria-label="Alerta Preventiva"
              value={alertaId}
              onChange={(e) => setAlertaId(e.target.value)}
              required
              disabled={submitting || submitSuccess}
              className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-3 text-sm
                focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                hover:border-border transition-all duration-300
                disabled:opacity-50 disabled:cursor-not-allowed
                [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
            >
              <option value="">Seleccionar alerta...</option>
              {alertas.map((alerta) => (
                <option key={alerta.id} value={alerta.id}>
                  {alerta.vehiculo_matricula} — {alerta.vehiculo_modelo} ({alerta.detalle})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Fecha */}
        <div className="space-y-2">
          <label
            htmlFor="fecha"
            className="block text-sm font-medium text-text-muted"
          >
            Fecha de Mantenimiento
          </label>
          <input
            id="fecha"
            type="date"
            aria-label="Fecha de Mantenimiento"
            value={fechaMantenimiento}
            onChange={(e) => setFechaMantenimiento(e.target.value)}
            required
            disabled={submitting || submitSuccess}
            className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-3 text-sm
              focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
              hover:border-border transition-all duration-300
              disabled:opacity-50 disabled:cursor-not-allowed
              [color-scheme:dark]"
          />
        </div>

        {/* Observaciones */}
        <div className="space-y-2">
          <label
            htmlFor="observaciones"
            className="block text-sm font-medium text-text-muted"
          >
            Observaciones
          </label>
          <textarea
            id="observaciones"
            aria-label="Observaciones"
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            rows={4}
            disabled={submitting || submitSuccess}
            placeholder="Detalle del trabajo realizado..."
            className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-3 text-sm
              focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
              hover:border-border transition-all duration-300 resize-y
              placeholder:text-text-dim
              disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {/* Solicitud de Extracción */}
        <div className="space-y-4 rounded-xl border border-border-subtle bg-bg-elevated p-4">
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            <h2 className="text-sm font-semibold text-text-primary">
              Solicitud de Extracción
            </h2>
          </div>

          <p className="text-xs text-text-dim">
            Opcional: solicitar piezas del depósito junto con este informe.
          </p>

          {loadingPiezas ? (
            <div className="flex items-center gap-2 text-sm text-text-dim">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando piezas...
            </div>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              {/* Pieza selector */}
              <div className="flex-1 space-y-1.5 min-w-[200px]">
                <label
                  htmlFor="pieza"
                  className="block text-xs font-medium text-text-muted"
                >
                  Pieza
                </label>
                <select
                  id="pieza"
                  aria-label="Pieza"
                  value={selectedPiezaId}
                  onChange={(e) => setSelectedPiezaId(e.target.value)}
                  disabled={submitting || submitSuccess}
                  className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-3 py-2.5 text-sm
                    focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                    hover:border-border transition-all duration-300
                    disabled:opacity-50 disabled:cursor-not-allowed
                    [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
                >
                  <option value="">Seleccionar pieza...</option>
                  {piezas.map((pieza) => (
                    <option key={pieza.id} value={pieza.id}>
                      {pieza.codigo} — {pieza.descripcion} (disp: {pieza.cantidadDisponible})
                    </option>
                  ))}
                </select>
              </div>

              {/* Cantidad */}
              <div className="w-28 space-y-1.5">
                <label
                  htmlFor="cantidad"
                  className="block text-xs font-medium text-text-muted"
                >
                  Cantidad solicitada
                </label>
                <input
                  id="cantidad"
                  type="number"
                  aria-label="Cantidad solicitada"
                  min={1}
                  value={cantidadSolicitada}
                  onChange={(e) => setCantidadSolicitada(e.target.value)}
                  disabled={submitting || submitSuccess}
                  className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-3 py-2.5 text-sm
                    focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                    hover:border-border transition-all duration-300
                    disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              {/* Agregar button */}
              <button
                type="button"
                onClick={handleAgregarPieza}
                disabled={
                  submitting || submitSuccess || !selectedPiezaId || !cantidadSolicitada
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/70 hover:bg-amber-500
                  disabled:bg-amber-500/30 disabled:cursor-not-allowed
                  px-4 py-2.5 text-sm font-medium text-text-primary transition-all"
              >
                <Plus className="h-4 w-4" />
                Agregar
              </button>
            </div>
          )}

          {/* Selected items list */}
          {solicitudItems.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-medium text-text-muted">
                Piezas solicitadas ({solicitudItems.length})
              </p>
              <div className="space-y-2">
                {solicitudItems.map((item) => {
                  const pieza = piezas.find((p) => p.id === item.pieza_id);
                  return (
                    <div
                      key={item.pieza_id}
                      className="flex items-center justify-between rounded-lg bg-bg-elevated px-3 py-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-text-primary truncate">
                          {item.descripcion}
                        </p>
                        <p className="text-xs text-text-dim">
                          Cant: {item.cantidad_solicitada}
                          {pieza && (
                            <span className="ml-2">
                              (disp: {pieza.cantidadDisponible})
                            </span>
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuitarPieza(item.pieza_id)}
                        disabled={submitting || submitSuccess}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs
                          text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all
                          disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <X className="h-3.5 w-3.5" />
                        Quitar
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={
              submitting || submitSuccess || !canCreate || !alertaId || !fechaMantenimiento
            }
            className="inline-flex items-center gap-2 rounded-xl bg-blue-500/80 hover:bg-blue-500
              disabled:bg-blue-500/30 disabled:cursor-not-allowed
              px-6 py-2.5 text-sm font-medium text-text-primary transition-all"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creando...
              </>
            ) : (
              "Crear Informe"
            )}
          </button>

          <button
            type="button"
            onClick={() => router.push("/mantenimientos")}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium
              text-text-muted hover:text-text-primary bg-bg-elevated hover:bg-bg-hover transition-all
              disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Cancelar
          </button>
        </div>
      </form>
    </Shell>
  );
}
