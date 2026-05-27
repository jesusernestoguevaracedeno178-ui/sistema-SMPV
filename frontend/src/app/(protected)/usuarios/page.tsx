"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { UserList } from "@/components/usuarios/UserList";
import { UserCreateModal } from "@/components/usuarios/UserCreateModal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { fetchUsers, deleteUser } from "@/lib/usuarios/api";
import { useAuth } from "@/lib/auth/context";
import type { User } from "@/lib/usuarios/types";
import type { NavItem } from "@/components/dashboard/sidebar";

const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  { label: "Reportes de averías", icon: "AlertTriangle", href: "/reportes-averias" },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
];

export default function UsuariosPage() {
  const { user, tokens } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Delete flow state
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const token = tokens?.access ?? "";

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUsers(token);
      setUsers(data);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message || "Error al cargar usuarios");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const directorCount = users.filter((u) => u.rol === "director").length;

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <Shell navItems={navItems} activeItem="/usuarios" userRol={user?.rol}>
      {/* Feedback banner */}
      {feedback && (
        <div
          data-testid="feedback-banner"
          className={`mb-4 p-3 rounded-xl border backdrop-blur-sm flex items-center gap-3 transition-all ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-200"
              : "bg-bg-elevated border-border text-rose-200"
          }`}
        >
          <span className="text-sm">{feedback.message}</span>
        </div>
      )}

      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Usuarios y Roles</h1>
          <p className="text-sm text-text-muted mt-1">Gestioná los usuarios del sistema y sus roles</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-text-primary bg-blue-600 rounded-lg hover:bg-blue-500 transition-all">
          <Plus className="w-4 h-4" />
          Nuevo Usuario
        </button>
      </div>

      <UserList
        users={users}
        currentUserId={user?.id ?? 0}
        loading={loading}
        error={error}
        onDelete={(targetUser) => setDeleteTarget(targetUser)}
        onRetry={loadUsers}
        directorCount={directorCount}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar usuario"
        message={
          deleteTarget
            ? `¿Está seguro de que desea eliminar a "${deleteTarget.full_name}"?`
            : ""
        }
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={actionLoading}
        onConfirm={async () => {
          if (!deleteTarget || !token) return;
          const target = deleteTarget;
          setActionLoading(true);
          try {
            await deleteUser(target.id, token);
            setDeleteTarget(null);
            showFeedback("success", `Usuario "${target.full_name}" eliminado`);
            loadUsers();
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Error al eliminar usuario";
            showFeedback("error", message);
            setDeleteTarget(null);
          } finally {
            setActionLoading(false);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <UserCreateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          setModalOpen(false);
          loadUsers();
        }}
      />
    </Shell>
  );
}
