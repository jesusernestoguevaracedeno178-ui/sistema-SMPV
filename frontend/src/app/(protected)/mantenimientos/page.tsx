"use client";

import { useState, useEffect, useCallback } from "react";
import { AlertTriangle, RefreshCw, Plus } from "lucide-react";
import Link from "next/link";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import { fetchInformes } from "@/lib/informes/api";
import { InformeTable } from "@/components/informes/informe-table";
import type { Informe, SolicitudExtraccionInfo } from "@/lib/informes/types";
import type { NavItem } from "@/components/dashboard/sidebar";
import type { SolicitudEstado } from "@/lib/solicitudes/types";
import { ESTADO_COLORS, ESTADO_LABELS } from "@/lib/solicitudes/types";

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

function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      className="mb-6 flex items-center gap-3 rounded-xl border border-border bg-bg-elevated px-4 py-3
        text-sm text-red-400"
    >
      <AlertTriangle className="h-5 w-5 shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium
          bg-red-500/20 hover:bg-red-500/30 transition-all"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Reintentar
      </button>
    </div>
  );
}

function SolicitudDetailSection({
  solicitud,
}: {
  solicitud: SolicitudExtraccionInfo;
}) {
  const solicitudColor =
    ESTADO_COLORS[solicitud.estado as SolicitudEstado] || ESTADO_COLORS.pendiente;
  const solicitudLabel =
    ESTADO_LABELS[solicitud.estado as SolicitudEstado] || solicitud.estado;

  return (
    <div className="mb-8 rounded-xl border border-border-subtle bg-bg-elevated p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-text-primary">
          Solicitud de extracción #{solicitud.id}
        </h2>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${solicitudColor}`}
        >
          {solicitudLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-text-dim text-xs uppercase tracking-wider mb-1">
            Fecha de solicitud
          </p>
          <p className="text-text-primary">{solicitud.fecha_solicitud}</p>
        </div>
        <div>
          <p className="text-text-dim text-xs uppercase tracking-wider mb-1">
            Estado
          </p>
          <p className="text-text-primary">{solicitudLabel}</p>
        </div>
      </div>

      {solicitud.aprobacion && (
        <>
          <hr className="border-border-subtle my-4" />
          <h3 className="text-sm font-medium text-text-primary mb-3">Aprobación</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-text-dim text-xs uppercase tracking-wider mb-1">
                Director
              </p>
              <p className="text-text-primary">
                {solicitud.aprobacion.director_nombre}
              </p>
            </div>
            <div>
              <p className="text-text-dim text-xs uppercase tracking-wider mb-1">
                Fecha de decisión
              </p>
              <p className="text-text-primary">
                {solicitud.aprobacion.fecha_decision}
              </p>
            </div>
            {solicitud.aprobacion.observaciones && (
              <div className="col-span-2">
                <p className="text-text-dim text-xs uppercase tracking-wider mb-1">
                  Observaciones
                </p>
                <p className="text-text-primary">
                  {solicitud.aprobacion.observaciones}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function MantenimientosPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;

  const [informes, setInformes] = useState<Informe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selectedInforme = selectedId
    ? informes.find((i) => i.id === selectedId) ?? null
    : null;

  const loadInformes = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    fetchInformes({ token, page })
      .then((data) => {
        setInformes(data.informes);
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err);
        setLoading(false);
      });
  }, [token, page]);

  useEffect(() => {
    loadInformes();
  }, [loadInformes]);

  return (
    <Shell
      navItems={navItems}
      activeItem="/mantenimientos"
      userRol={user?.rol}
    >
      {error && <ErrorBanner message={error.message} onRetry={loadInformes} />}

      <div className="mb-8">
        <div className="flex items-start justify-between">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-text-primary">
              Informes de Mantenimiento
            </h1>
            <p className="text-sm text-text-muted mt-1">
              Gestiona los informes de mantenimiento generados a partir de
              alertas preventivas.
            </p>
          </div>

          {canManage(user?.rol ?? "", ["tecnico", "director"]) && (
            <Link
              href="/mantenimientos/nuevo"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-500/80 hover:bg-blue-500
                px-4 py-2.5 text-sm font-medium text-text-primary transition-all"
            >
              <Plus className="h-4 w-4" />
              Nuevo Informe
            </Link>
          )}
        </div>
      </div>

      <InformeTable
        informes={informes}
        loading={loading && !error}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        selectedId={selectedId}
        onRowSelect={(id) => setSelectedId((prev) => (prev === id ? null : id))}
      />

      {selectedInforme?.solicitud_extraccion && (
        <SolicitudDetailSection
          solicitud={selectedInforme.solicitud_extraccion}
        />
      )}
    </Shell>
  );
}
