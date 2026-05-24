"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { UserList } from "@/components/usuarios/UserList";
import { UserCreateModal } from "@/components/usuarios/UserCreateModal";
import { fetchUsers } from "@/lib/usuarios/api";
import { useAuth } from "@/lib/auth/context";
import type { User } from "@/lib/usuarios/types";
import type { NavItem, FleetStatusItem } from "@/components/dashboard/sidebar";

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

const fleetStatusForSidebar: FleetStatusItem[] = [
  { label: "Activo", count: 0, color: "#22c55e" },
  { label: "En taller", count: 0, color: "#eab308" },
  { label: "Fuera de servicio", count: 0, color: "#ef4444" },
];

export default function UsuariosPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUsers();
      setUsers(data);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message || "Error al cargar usuarios");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const directorCount = users.filter((u) => u.rol === "director").length;

  return (
    <Shell
      navItems={navItems}
      fleetStatus={fleetStatusForSidebar}
      activeItem="/usuarios"
    >
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Usuarios y Roles</h1>
          <p className="text-sm text-white/50 mt-1">
            Gestioná los usuarios del sistema y sus roles
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-all"
        >
          <Plus className="w-4 h-4" />
          Nuevo Usuario
        </button>
      </div>

      {/* User list */}
      <UserList
        users={users}
        currentUserId={user?.id ?? 0}
        loading={loading}
        error={error}
        onDelete={async (targetUser) => {
          if (!window.confirm(`¿Está seguro de que desea eliminar a "${targetUser.full_name}"?`)) {
            return;
          }
          try {
            const { deleteUser } = await import("@/lib/usuarios/api");
            await deleteUser(targetUser.id);
            await loadUsers();
          } catch (err: unknown) {
            const e = err as { message?: string };
            setError(e.message || "Error al eliminar usuario");
          }
        }}
        onRetry={loadUsers}
        directorCount={directorCount}
      />

      {/* Create modal */}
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
