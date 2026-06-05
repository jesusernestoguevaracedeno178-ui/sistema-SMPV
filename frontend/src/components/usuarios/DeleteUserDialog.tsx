"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, X, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { fetchUsersByRole, fetchAssignedCounts } from "@/lib/usuarios/api";
import type { User, UserOption, AssignedCounts } from "@/lib/usuarios/types";

export interface DeleteUserDialogProps {
  open: boolean;
  user: User;
  onConfirm: (replacementUserId: number) => void;
  onCancel: () => void;
}

export function DeleteUserDialog({ open, user, onConfirm, onCancel }: DeleteUserDialogProps) {
  const { tokens } = useAuth();
  const token = tokens?.access ?? "";

  const [replacementId, setReplacementId] = useState<number | "">("");
  const [users, setUsers] = useState<UserOption[]>([]);
  const [counts, setCounts] = useState<AssignedCounts | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !token) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [fetchedUsers, fetchedCounts] = await Promise.all([
          fetchUsersByRole(user.rol, token),
          fetchAssignedCounts(user.id, token),
        ]);
        if (cancelled) return;
        // Exclude the target user from the list
        const filtered = fetchedUsers.filter((u) => u.id !== user.id);
        setUsers(filtered);
        setCounts(fetchedCounts);
        // Auto-select first available replacement
        if (filtered.length > 0) {
          setReplacementId(filtered[0].id);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const e = err as { message?: string };
          setError(e.message || "Error al cargar datos");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [open, user.id, user.rol, token]);

  if (!open) return null;

  const totalCount = counts
    ? counts.vehiculos + counts.informes + counts.piezas + counts.aprobaciones
    : 0;
  const canConfirm = replacementId !== "" && !loading;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Eliminar usuario"
    >
      <div
        className="w-full max-w-md mx-4 rounded-xl border border-border bg-[#0a0f1e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            <h2 className="text-lg font-semibold text-text-primary">Eliminar usuario</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-all"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          <p className="text-sm text-text-primary/70 leading-relaxed">
            Vas a eliminar a <strong className="text-text-primary">{user.display_name}</strong>.
            Para conservar sus datos asociados, transferí sus responsabilidades a otro usuario del mismo rol.
          </p>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20" data-testid="dialog-error">
              <p className="text-sm text-rose-200">{error}</p>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="flex items-center justify-center py-4" data-testid="dialog-loading">
              <Loader2 className="w-5 h-5 text-text-muted animate-spin" />
              <span className="ml-2 text-sm text-text-muted">Cargando datos...</span>
            </div>
          )}

          {/* Replacement selector */}
          {!loading && (
            <div>
              <label
                htmlFor="replacement-user"
                className="block text-sm font-medium text-text-primary/70 mb-1.5"
              >
                Transferir responsabilidades a:
              </label>
              <select
                id="replacement-user"
                value={replacementId}
                onChange={(e) => setReplacementId(e.target.value ? Number(e.target.value) : "")}
                data-testid="select-replacement"
                className="w-full px-3 py-2 text-sm text-text-primary bg-bg-elevated border border-border rounded-lg
                  focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all appearance-none [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
              >
                {users.length === 0 && (
                  <option value="">
                    No hay usuarios disponibles
                  </option>
                )}
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.display_name} (@{u.username})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Counts preview */}
          {!loading && counts && (
            <div className="p-3 rounded-lg bg-bg-elevated border border-border-subtle" data-testid="counts-preview">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2">
                Elementos a transferir
              </p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-text-primary/70">Vehículos</span>
                  <span className="font-medium text-text-primary">{counts.vehiculos}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-primary/70">Informes</span>
                  <span className="font-medium text-text-primary">{counts.informes}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-primary/70">Piezas</span>
                  <span className="font-medium text-text-primary">{counts.piezas}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-primary/70">Aprobaciones</span>
                  <span className="font-medium text-text-primary">{counts.aprobaciones}</span>
                </div>
              </div>
              {totalCount === 0 && (
                <p className="text-xs text-text-dim mt-2">Este usuario no tiene elementos asociados.</p>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-subtle">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-text-primary/60 bg-bg-elevated rounded-lg
              hover:bg-bg-hover hover:text-text-primary disabled:opacity-50 transition-all"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => canConfirm && onConfirm(Number(replacementId))}
            disabled={!canConfirm}
            data-testid="confirm-transfer"
            className="px-4 py-2 text-sm font-medium text-text-primary bg-rose-600 rounded-lg
              hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {loading ? "Cargando..." : "Transferir y eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
}
