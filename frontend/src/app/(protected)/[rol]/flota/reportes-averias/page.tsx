"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import { fetchAverias, updateAveriaStatus, updateAveria, deleteAveria } from "@/lib/averias/api";
import { AveriaHeader } from "@/components/averias/averia-header";
import { AveriaTable } from "@/components/averias/averia-table";
import { AveriaCreateModal } from "@/components/averias/AveriaCreateModal";
import { AveriaForm } from "@/components/averias/AveriaForm";
import { ModalLayout } from "@/components/ui/modal-layout";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useDebounce } from "@/lib/hooks/useDebounce";
import type { Averia, AveriaStatus, NivelUrgencia } from "@/lib/averias/types";

function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3
        text-sm text-emerald-300"
    >
      <CheckCircle2 className="h-5 w-5 shrink-0" />
      <span className="flex-1">{message}</span>
    </div>
  );
}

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

export default function ReportesAveriasPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;

  const [averias, setAverias] = useState<Averia[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const initialLoadDone = useRef(false);

  const [creating, setCreating] = useState(false);
  const [editingAveria, setEditingAveria] = useState<Averia | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deletingAveria, setDeletingAveria] = useState<Averia | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AveriaStatus | "todos">(
    "todos",
  );
  const [urgenciaFilter, setUrgenciaFilter] = useState<NivelUrgencia | "todos">(
    "todos",
  );
  const [page, setPage] = useState(1);

  const debouncedQuery = useDebounce(searchQuery, 300);

  const loadAverias = useCallback(() => {
    if (!token) return;

    if (!initialLoadDone.current) {
      setInitialLoading(true);
    }
    setError(null);

    fetchAverias({
      token,
      page,
      search: debouncedQuery || undefined,
      estado: statusFilter === "todos" ? undefined : statusFilter,
      nivel_urgencia: urgenciaFilter === "todos" ? undefined : urgenciaFilter,
    })
      .then((data) => {
        setAverias(data.averias);
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
        initialLoadDone.current = true;
        setInitialLoading(false);
      })
      .catch((err: Error) => {
        setError(err);
        initialLoadDone.current = true;
        setInitialLoading(false);
      });
  }, [token, page, debouncedQuery, statusFilter, urgenciaFilter]);

  useEffect(() => {
    loadAverias();
  }, [loadAverias]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, urgenciaFilter]);

  const canChangeStatus =
    canManage(user?.rol ?? "", ["tecnico", "director"]);
  const canManageAveria =
    canManage(user?.rol ?? "", ["director", "operador"]);

  const handleStatusChange = useCallback(
    async (averia: Averia, newStatus: AveriaStatus) => {
      if (!token || !canChangeStatus) return;
      try {
        const updated = await updateAveriaStatus(averia.id, newStatus, token);
        setAverias((prev) =>
          prev.map((a) => (a.id === updated.id ? updated : a)),
        );
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Error al cambiar estado"));
        loadAverias();
      }
    },
    [token, canChangeStatus, loadAverias],
  );

  const handleEdit = useCallback(
    async (averia: Averia) => {
      setEditingAveria(averia);
    },
    [],
  );

  const handleEditSave = useCallback(() => {
    setEditingAveria(null);
    setSuccessMessage("Avería actualizada correctamente.");
    loadAverias();
    setTimeout(() => setSuccessMessage(null), 3000);
  }, [loadAverias]);

  const handleDelete = useCallback((averia: Averia) => {
    setDeletingAveria(averia);
  }, []);

  async function handleDeleteConfirm() {
    if (!deletingAveria || !token) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAveria(deletingAveria.id, token);
      setDeletingAveria(null);
      setSuccessMessage("Avería eliminada correctamente.");
      loadAverias();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Error al eliminar la avería");
    } finally {
      setDeleting(false);
    }
  }

  const handleDeleteCancel = useCallback(() => {
    setDeletingAveria(null);
    setDeleteError(null);
  }, []);

  return (
    <>
      {error && <ErrorBanner message={error.message} onRetry={loadAverias} />}
      {successMessage && <SuccessBanner message={successMessage} />}

      <AveriaHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        urgenciaFilter={urgenciaFilter}
        onUrgenciaFilterChange={setUrgenciaFilter}
        onCreate={() => setCreating(true)}
      />

      <AveriaCreateModal
        open={creating}
        token={token ?? ""}
        onClose={() => setCreating(false)}
        onSave={loadAverias}
      />

      {/* Edit Averia Modal */}
      <ModalLayout
        open={editingAveria !== null}
        onClose={() => setEditingAveria(null)}
        title="Editar Avería"
      >
        {editingAveria && (
          <AveriaForm
            token={token ?? ""}
            onSave={handleEditSave}
            initialData={editingAveria}
            mode="edit"
          />
        )}
      </ModalLayout>

      <ConfirmDialog
        open={!!deletingAveria}
        title="Eliminar Avería"
        message={
          deleteError
            ? deleteError
            : `¿Estás seguro de que deseas eliminar la avería #${deletingAveria?.id ?? ""} de ${deletingAveria?.vehiculo_matricula ?? ""}?`
        }
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />

      <AveriaTable
        averias={averias}
        loading={initialLoading && !error}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onStatusChange={canChangeStatus ? handleStatusChange : () => {}}
        canManage={canManageAveria}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </>
  );
}
