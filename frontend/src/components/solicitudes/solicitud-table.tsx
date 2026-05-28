"use client";

import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { EstadoBadge } from "./estado-badge";
import type { SolicitudExtraccion } from "@/lib/solicitudes/types";

export interface SolicitudTableProps {
  solicitudes: SolicitudExtraccion[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSelectSolicitud: (solicitud: SolicitudExtraccion) => void;
}

interface ColumnDef {
  key: string;
  label: string;
  className?: string;
}

const COLUMNS: ColumnDef[] = [
  { key: "id", label: "ID", className: "w-16" },
  { key: "vehiculo", label: "Vehículo" },
  { key: "tecnico", label: "Técnico" },
  { key: "piezas", label: "Piezas" },
  { key: "fecha", label: "Fecha" },
  { key: "estado", label: "Estado" },
];

function SkeletonRow() {
  return (
    <tr className="border-b border-border-subtle">
      {COLUMNS.map((col) => (
        <td key={col.key} className="px-3 py-3">
          <div className="skeleton h-4 w-full rounded" />
        </td>
      ))}
    </tr>
  );
}

function SkeletonSolicitudCard() {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="skeleton h-4 w-16" />
        <div className="skeleton h-5 w-20 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-3 w-full rounded" />
        ))}
      </div>
    </div>
  );
}

function SolicitudCard({
  solicitud,
  onSelectSolicitud,
}: {
  solicitud: SolicitudExtraccion;
  onSelectSolicitud: (solicitud: SolicitudExtraccion) => void;
}) {
  return (
    <div
      className="glass-card p-4 space-y-3 cursor-pointer"
      onClick={() => onSelectSolicitud(solicitud)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-bg-elevated">
            <AlertTriangle className="w-4 h-4 text-text-dim" />
          </div>
          <p className="text-sm font-semibold text-text-primary">
            {solicitud.id}
          </p>
        </div>
        <EstadoBadge estado={solicitud.estado} />
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div>
          <span className="text-text-dim">Vehículo: </span>
          <span className="text-text-primary font-medium">
            {solicitud.vehiculo_dominio}
          </span>
        </div>
        <div>
          <span className="text-text-dim">Técnico: </span>
          <span className="text-text-primary">{solicitud.tecnico_nombre}</span>
        </div>
        <div>
          <span className="text-text-dim">Piezas: </span>
          <span className="text-text-primary">
            {solicitud.piezas_count} piezas
          </span>
        </div>
        <div>
          <span className="text-text-dim">Fecha: </span>
          <span className="text-text-primary">
            {formatDate(solicitud.fecha_solicitud)}
          </span>
        </div>
      </div>
    </div>
  );
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function SolicitudTable({
  solicitudes,
  loading,
  page,
  totalPages,
  onPageChange,
  onSelectSolicitud,
}: SolicitudTableProps) {
  const isMobile = useIsMobile();

  if (loading) {
    return (
      <section className="mb-8">
        {isMobile ? (
          <div
            className="grid grid-cols-1 gap-3"
            data-testid="solicitud-table-mobile"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonSolicitudCard key={i} />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-subtle">
                  {COLUMNS.map((col) => (
                    <th
                      key={col.key}
                      className={`px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider ${col.className || ""}`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }).map((_, i) => (
                  <SkeletonRow key={i} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (solicitudes.length === 0) {
    return (
      <section className="mb-8">
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <AlertTriangle className="w-12 h-12 text-text-dim mb-4" />
          <p className="text-lg font-medium text-text-muted">
            No hay solicitudes pendientes
          </p>
          <p className="text-sm text-text-dim mt-1">
            Las solicitudes de extracción aparecerán aquí una vez que sean
            creadas.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      {/* Desktop Table */}
      {!isMobile && (
        <div className="overflow-x-auto rounded-xl border border-border-subtle">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-subtle bg-bg-elevated">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider ${col.className || ""}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {solicitudes.map((solicitud) => (
                <tr
                  key={solicitud.id}
                  onClick={() => onSelectSolicitud(solicitud)}
                  className="border-b border-border-subtle hover:bg-bg-elevated transition-colors cursor-pointer"
                >
                  <td className="px-3 py-3 text-text-primary/60">{solicitud.id}</td>
                  <td className="px-3 py-3">
                    <div className="font-medium text-text-primary">
                      {solicitud.vehiculo_dominio}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-text-primary/70">
                    {solicitud.tecnico_nombre}
                  </td>
                  <td className="px-3 py-3 text-text-primary/70">
                    {solicitud.piezas_count} piezas
                  </td>
                  <td className="px-3 py-3 text-text-primary/60">
                    {formatDate(solicitud.fecha_solicitud)}
                  </td>
                  <td className="px-3 py-3">
                    <EstadoBadge estado={solicitud.estado} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile Card Grid */}
      {isMobile && (
        <div
          className="grid grid-cols-1 gap-3"
          data-testid="solicitud-table-mobile"
        >
          {solicitudes.map((solicitud) => (
            <SolicitudCard
              key={solicitud.id}
              solicitud={solicitud}
              onSelectSolicitud={onSelectSolicitud}
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-4 px-1">
        <p className="text-sm text-text-muted">
          Página {page} de {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-primary/60
              bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-primary/60
              transition-all"
            aria-label="Anterior"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-primary/60
              bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-primary/60
              transition-all"
            aria-label="Siguiente"
          >
            Siguiente
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
