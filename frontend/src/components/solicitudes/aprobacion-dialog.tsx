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
        className="w-full max-w-lg mx-4 rounded-xl border border-white/10 bg-[#0a0f1e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-white">
              Solicitud #{solicitud.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-all"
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
              <p className="text-white/40 text-xs uppercase tracking-wider mb-1">
                Vehículo
              </p>
              <p className="text-white font-medium">
                {solicitud.vehiculo_dominio}
              </p>
            </div>
            <div>
              <p className="text-white/40 text-xs uppercase tracking-wider mb-1">
                Técnico
              </p>
              <p className="text-white font-medium">
                {solicitud.tecnico_nombre}
              </p>
            </div>
            <div>
              <p className="text-white/40 text-xs uppercase tracking-wider mb-1">
                Piezas
              </p>
              <p className="text-white font-medium">
                {solicitud.piezas_count} piezas
              </p>
            </div>
            <div>
              <p className="text-white/40 text-xs uppercase tracking-wider mb-1">
                Estado
              </p>
              <EstadoBadge estado={solicitud.estado} />
            </div>
          </div>

          <div>
            <p className="text-white/40 text-xs uppercase tracking-wider mb-1">
              Fecha de solicitud
            </p>
            <p className="text-white/70 text-sm">
              {formatDate(solicitud.fecha_solicitud)}
            </p>
          </div>

          {/* Observaciones textarea */}
          <div>
            <label
              htmlFor="observaciones"
              className="block text-white/40 text-xs uppercase tracking-wider mb-1"
            >
              Observaciones
            </label>
            <textarea
              id="observaciones"
              value={observaciones}
              onChange={handleObservacionesChange}
              placeholder="Observaciones (opcional para aprobar, requeridas para rechazar)"
              rows={3}
              className="w-full rounded-xl bg-white/5 backdrop-blur-xl border border-white/10 text-white px-4 py-3 text-sm
                focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                hover:border-white/20 transition-all duration-300 resize-none placeholder:text-white/30"
            />
            {rejectError && (
              <p className="text-red-400 text-xs mt-1">
                Las observaciones son requeridas
              </p>
            )}
          </div>

          {/* File upload for approve */}
          <div>
            <label className="block text-white/40 text-xs uppercase tracking-wider mb-1">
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
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white/60
                bg-white/5 rounded-lg hover:bg-white/10 hover:text-white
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
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white/60 bg-white/5 rounded-lg
              hover:bg-white/10 hover:text-white disabled:opacity-50 transition-all"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleReject}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white rounded-lg
              bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Rechazar
          </button>
          <button
            type="button"
            onClick={handleApprove}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white rounded-lg
              bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Aprobar
          </button>
        </div>
      </div>
    </div>
  );
}
