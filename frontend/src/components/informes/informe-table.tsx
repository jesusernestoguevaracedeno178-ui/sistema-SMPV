"use client";

import { FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { Informe } from "@/lib/informes/types";
import type { SolicitudEstado } from "@/lib/solicitudes/types";
import { ESTADO_COLORS, ESTADO_LABELS } from "@/lib/solicitudes/types";

export interface InformeTableProps {
  informes: Informe[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  selectedId?: number | null;
  onRowSelect?: (id: number) => void;
}

interface ColumnDef {
  key: string;
  label: string;
  className?: string;
}

const COLUMNS: ColumnDef[] = [
  { key: "id", label: "ID", className: "w-16" },
  { key: "vehiculo", label: "Vehículo" },
  { key: "alerta", label: "Alerta" },
  { key: "observaciones", label: "Observaciones" },
  { key: "fecha", label: "Fecha Mantenimiento" },
  { key: "solicitud", label: "Solicitud" },
  { key: "tecnico", label: "Técnico" },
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

function SkeletonInformeCard() {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="skeleton h-4 w-16" />
        <div className="skeleton h-3 w-24" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton h-3 w-full rounded" />
        ))}
      </div>
    </div>
  );
}

function InformeCard({
  informe,
  selectedId,
  onRowSelect,
}: {
  informe: Informe;
  selectedId?: number | null;
  onRowSelect?: (id: number) => void;
}) {
  return (
    <div
      className={`glass-card p-4 space-y-3 ${
        onRowSelect ? "cursor-pointer" : ""
      } ${selectedId === informe.id ? "ring-1 ring-accent-blue" : ""}`}
      onClick={() => onRowSelect?.(informe.id)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-bg-elevated">
            <FileText className="w-4 h-4 text-text-dim" />
          </div>
          <p className="text-sm font-semibold text-text-primary">
            #{informe.id}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div>
          <span className="text-text-dim">Vehículo: </span>
          <span className="text-text-primary">
            {informe.vehiculo_matricula ? (
              <>
                {informe.vehiculo_matricula}{" "}
                {informe.vehiculo_modelo || ""}
              </>
            ) : (
              "—"
            )}
          </span>
        </div>
        <div>
          <span className="text-text-dim">Alerta #: </span>
          <span className="text-text-primary font-mono">
            #{informe.alerta_preventiva}
          </span>
        </div>
        <div className="col-span-2">
          <span className="text-text-dim">Observaciones: </span>
          <span className="text-text-primary">
            {informe.observaciones || "—"}
          </span>
        </div>
        <div>
          <span className="text-text-dim">Fecha: </span>
          <span className="text-text-primary">
            {informe.fecha_mantenimiento}
          </span>
        </div>
        <div>
          <span className="text-text-dim">Solicitud: </span>
          {informe.solicitud_extraccion ? (
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                ESTADO_COLORS[
                  informe.solicitud_extraccion
                    .estado as SolicitudEstado
                ] || ESTADO_COLORS.pendiente
              }`}
            >
              {ESTADO_LABELS[
                informe.solicitud_extraccion
                  .estado as SolicitudEstado
              ] || informe.solicitud_extraccion.estado}
            </span>
          ) : (
            <span className="text-text-dim">—</span>
          )}
        </div>
        <div>
          <span className="text-text-dim">Técnico: </span>
          <span className="text-text-primary font-medium">
            {informe.tecnico.username}
          </span>
        </div>
      </div>
    </div>
  );
}

export function InformeTable({
  informes,
  loading,
  page,
  totalPages,
  onPageChange,
  selectedId,
  onRowSelect,
}: InformeTableProps) {
  const isMobile = useIsMobile();

  if (loading) {
    return (
      <section className="mb-8">
        {isMobile ? (
          <div
            className="grid grid-cols-1 gap-3"
            data-testid="informe-table-mobile"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonInformeCard key={i} />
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
                      className={`px-3 py-3 text-left text-xs font-medium text-text-dim uppercase tracking-wider ${col.className || ""}`}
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

  if (informes.length === 0) {
    return (
      <section className="mb-8">
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <FileText className="w-12 h-12 text-text-dim mb-4" />
          <p className="text-lg font-medium text-text-muted">
            No hay informes de mantenimiento
          </p>
          <p className="text-sm text-text-dim mt-1">
            Los informes de mantenimiento aparecerán aquí una vez que sean
            creados desde una alerta preventiva.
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
                    className={`px-3 py-3 text-left text-xs font-medium text-text-dim uppercase tracking-wider ${col.className || ""}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {informes.map((informe) => (
                <tr
                  key={informe.id}
                  onClick={() => onRowSelect?.(informe.id)}
                  className={`border-b border-border-subtle hover:bg-bg-elevated transition-colors ${
                    selectedId === informe.id ? "bg-bg-elevated" : ""
                  }`}
                  style={onRowSelect ? { cursor: "pointer" } : undefined}
                >
                  <td className="px-3 py-3 text-text-muted font-mono">
                    #{informe.id}
                  </td>
                  <td className="px-3 py-3">
                    {informe.vehiculo_matricula ? (
                      <>
                        <div className="font-medium text-text-primary">
                          {informe.vehiculo_matricula}
                        </div>
                        <div className="text-xs text-text-muted">
                          {informe.vehiculo_modelo || "—"}
                        </div>
                      </>
                    ) : (
                      <span className="text-text-dim">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span className="text-text-primary font-mono text-xs">
                      #{informe.alerta_preventiva}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-text-primary max-w-xs truncate">
                    {informe.observaciones || "—"}
                  </td>
                  <td className="px-3 py-3 text-text-primary">
                    {informe.fecha_mantenimiento}
                  </td>
                  <td className="px-3 py-3">
                    {informe.solicitud_extraccion ? (
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          ESTADO_COLORS[informe.solicitud_extraccion.estado as SolicitudEstado] || ESTADO_COLORS.pendiente
                        }`}
                      >
                        {ESTADO_LABELS[informe.solicitud_extraccion.estado as SolicitudEstado] || informe.solicitud_extraccion.estado}
                      </span>
                    ) : (
                      <span className="text-text-dim">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="text-text-primary font-medium">
                      {informe.tecnico.username}
                    </div>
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
          data-testid="informe-table-mobile"
        >
          {informes.map((informe) => (
            <InformeCard
              key={informe.id}
              informe={informe}
              selectedId={selectedId}
              onRowSelect={onRowSelect}
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-4 px-1">
        <p className="text-sm text-text-dim">
          Página {page} de {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-muted
              bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-muted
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
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-muted
              bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-muted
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
