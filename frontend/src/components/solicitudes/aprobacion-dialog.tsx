"use client";

import { useState, useRef } from "react";
import { X, FileText, Upload } from "lucide-react";
import { EstadoBadge } from "./estado-badge";
import type { SolicitudExtraccion } from "@/lib/solicitudes/types";

export interface AprobacionDialogProps {
  solicitud: SolicitudExtraccion | null;
  loading: boolean;
  onApprove: (observaciones: string, documento?: File) => void;
  onReject: (observaciones: string) => void;
  onCancel?: (id: number) => void;
  onReopen?: (id: number) => void;
  onDelete?: (id: number) => void;
  onClose: () => void;
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AprobacionDialog({
  solicitud,
  loading,
  onApprove,
  onReject,
  onCancel,
  onReopen,
  onDelete,
  onClose,
}: AprobacionDialogProps) {
  const [observaciones, setObservaciones] = useState("");
  const [documento, setDocumento] = useState<File | undefined>();
  const [rejectError, setRejectError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!solicitud) return null;

  const handleApprove = () => {
    setRejectError(false);
    onApprove(observaciones, documento);
  };

  const handleReject = () => {
    if (!observaciones.trim()) {
      setRejectError(true);
      return;
    }
    setRejectError(false);
    onReject(observaciones);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setDocumento(file);
  };

  const handleObservacionesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setObservaciones(e.target.value);
    if (rejectError && e.target.value.trim()) {
      setRejectError(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Solicitud #${solicitud.id}`}
    >
      <div
        className="w-full max-w-lg mx-4 rounded-xl border border-border bg-[#0a0f1e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-accent-blue" />
            <h2 className="text-lg font-semibold text-text-primary">
              Solicitud #{solicitud.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-all"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          {/* Solicitud info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-text-muted text-xs uppercase tracking-wider mb-1">
                Vehículo
              </p>
              <p className="text-text-primary font-medium">
                {solicitud.vehiculo_dominio}
              </p>
            </div>
            <div>
              <p className="text-text-muted text-xs uppercase tracking-wider mb-1">
                Técnico
              </p>
              <p className="text-text-primary font-medium">
                {solicitud.tecnico_nombre}
              </p>
            </div>
            <div>
              <p className="text-text-muted text-xs uppercase tracking-wider mb-1">
                Piezas
              </p>
              <p className="text-text-primary font-medium">
                {solicitud.piezas_count} piezas
              </p>
            </div>
            <div>
              <p className="text-text-muted text-xs uppercase tracking-wider mb-1">
                Estado
              </p>
              <EstadoBadge estado={solicitud.estado} />
            </div>
          </div>

          {/* Piezas table */}
          {solicitud.piezas && solicitud.piezas.length > 0 && (
            <div>
              <p className="text-text-muted text-xs uppercase tracking-wider mb-2">
                Piezas solicitadas
              </p>
              <div className="overflow-x-auto rounded-lg border border-border-subtle">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-bg-elevated border-b border-border-subtle">
                      <th className="px-3 py-2 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                        Código
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                        Descripción
                      </th>
                      <th className="px-3 py-2 text-right text-xs font-medium text-text-muted uppercase tracking-wider">
                        Cantidad
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {solicitud.piezas.map((pieza, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-border-subtle last:border-b-0"
                      >
                        <td className="px-3 py-2 text-text-primary font-mono text-xs">
                          {pieza.codigo}
                        </td>
                        <td className="px-3 py-2 text-text-primary/80">
                          {pieza.descripcion}
                        </td>
                        <td className="px-3 py-2 text-text-primary font-medium text-right">
                          {pieza.cantidad_solicitada}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div>
            <p className="text-text-muted text-xs uppercase tracking-wider mb-1">
              Fecha de solicitud
            </p>
            <p className="text-text-primary/70 text-sm">
              {formatDate(solicitud.fecha_solicitud)}
            </p>
          </div>

          {/* Observaciones textarea — only for pending solicitudes */}
          {solicitud.estado !== "aprobada" && (
          <div>
            <label
              htmlFor="observaciones"
              className="block text-text-muted text-xs uppercase tracking-wider mb-1"
            >
              Observaciones
            </label>
            <textarea
              id="observaciones"
              value={observaciones}
              onChange={handleObservacionesChange}
              placeholder="Observaciones (opcional para aprobar, requeridas para rechazar)"
              rows={3}
              className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-3 text-sm
                focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                hover:border-border transition-all duration-300 resize-none placeholder:text-text-dim"
            />
            {rejectError && (
              <p className="text-red-400 text-xs mt-1">
                Las observaciones son requeridas
              </p>
            )}
          </div>
          )}

          {/* File upload for approve — only for pending solicitudes */}
          {solicitud.estado !== "aprobada" && (
          <div>
            <label className="block text-text-muted text-xs uppercase tracking-wider mb-1">
              Documento adjunto (opcional)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.png"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Seleccionar archivo"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-text-primary/60
                bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
                disabled:opacity-50 transition-all"
            >
              <Upload className="w-4 h-4" />
              {documento ? documento.name : "Adjuntar archivo"}
            </button>
            {documento && (
              <button
                type="button"
                onClick={() => {
                  setDocumento(undefined);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="ml-2 text-xs text-red-400 hover:text-red-300 transition-all"
              >
                Quitar
              </button>
            )}
          </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-subtle">
          {solicitud.estado === "aprobada" && onCancel ? (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-text-primary/60 bg-bg-elevated rounded-lg
                  hover:bg-bg-hover hover:text-text-primary disabled:opacity-50 transition-all"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => onCancel(solicitud.id)}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-text-primary rounded-lg
                  bg-yellow-600 hover:bg-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Cancelar aprobación
              </button>
            </>
          ) : solicitud.estado === "cancelada" && (onReopen || onDelete) ? (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-text-primary/60 bg-bg-elevated rounded-lg
                  hover:bg-bg-hover hover:text-text-primary disabled:opacity-50 transition-all"
              >
                Cerrar
              </button>
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(solicitud.id)}
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-text-primary rounded-lg
                    bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Eliminar
                </button>
              )}
              {onReopen && (
                <button
                  type="button"
                  onClick={() => onReopen(solicitud.id)}
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-text-primary rounded-lg
                    bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Reabrir
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-text-primary/60 bg-bg-elevated rounded-lg
                  hover:bg-bg-hover hover:text-text-primary disabled:opacity-50 transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-text-primary rounded-lg
                  bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Rechazar
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-text-primary rounded-lg
                  bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Aprobar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
