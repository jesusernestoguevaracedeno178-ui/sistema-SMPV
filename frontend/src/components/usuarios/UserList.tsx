"use client";

import { AlertTriangle, RefreshCw, Trash2, Users } from "lucide-react";
import type { User } from "@/lib/usuarios/types";

export interface UserListProps {
  users: User[];
  currentUserId: number;
  loading: boolean;
  error: string | null;
  onDelete: (user: User) => void;
  onRetry: () => void;
  directorCount: number;
}

const ROL_LABELS: Record<string, string> = {
  director: "Director",
  operador: "Operador",
  tecnico: "Técnico",
  economico: "Económico",
};

const ROL_COLORS: Record<string, string> = {
  director: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  operador: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  tecnico: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  economico: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
};

function RolBadge({ rol }: { rol: string }) {
  const colorClass = ROL_COLORS[rol] || "bg-white/5 text-white/60 border-white/10";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorClass}`}
    >
      {ROL_LABELS[rol] || rol}
    </span>
  );
}

export function UserList({
  users,
  currentUserId,
  loading,
  error,
  onDelete,
  onRetry,
  directorCount,
}: UserListProps) {
  if (loading) {
    return (
      <section className="mb-8" data-testid="loading-skeleton">
        <div className="overflow-x-auto rounded-xl border border-white/5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Nombre
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Rol
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 3 }).map((_, i) => (
                <tr key={i} className="border-b border-white/5">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-3 py-3">
                      <div className="skeleton h-4 w-full rounded" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <div
        className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 backdrop-blur-sm flex items-center justify-between gap-4"
        data-testid="error-banner"
      >
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <p className="text-sm text-rose-200">{error}</p>
        </div>
        <button
          onClick={onRetry}
          data-testid="retry-button"
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-500/15 rounded-lg hover:bg-rose-500/25 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reintentar
        </button>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <section className="mb-8">
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <Users className="w-12 h-12 text-white/10 mb-4" />
          <p className="text-lg font-medium text-white/50">
            No hay usuarios registrados
          </p>
          <p className="text-sm text-white/30 mt-1">
            Comienza creando un nuevo usuario.
          </p>
        </div>
      </section>
    );
  }

  const isLastDirector = directorCount <= 1;

  return (
    <section className="mb-8">
      <div className="overflow-x-auto rounded-xl border border-white/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 bg-white/[0.02]">
              <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                ID
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                Nombre
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                Email
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                Rol
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                Estado
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              const isProtectedDirector = isLastDirector && user.rol === "director";
              const cannotDelete = isSelf || isProtectedDirector;

              return (
                <tr
                  key={user.id}
                  className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-3 py-3 text-white/50 text-xs">{user.id}</td>
                  <td className="px-3 py-3 font-medium text-white">
                    {user.full_name}
                  </td>
                  <td className="px-3 py-3 text-white/70">{user.email}</td>
                  <td className="px-3 py-3">
                    <RolBadge rol={user.rol} />
                  </td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Activo
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDelete(user)}
                        disabled={cannotDelete}
                        data-testid={`delete-user-${user.id}`}
                        title={
                          isSelf
                            ? "No puedes eliminar tu propio usuario"
                            : isProtectedDirector
                              ? "No puedes eliminar al último usuario DIRECTOR"
                              : `Eliminar ${user.full_name}`
                        }
                        className={`p-1.5 rounded-lg transition-all ${
                          cannotDelete
                            ? "text-white/10 cursor-not-allowed"
                            : "text-white/40 hover:text-rose-400 hover:bg-white/5"
                        }`}
                        aria-label={`Eliminar ${user.full_name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
