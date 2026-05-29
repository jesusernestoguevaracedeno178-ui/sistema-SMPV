"use client";

import { motion } from "framer-motion";
import { Bell, X, AlertTriangle, Wrench, FileText, Info, ClipboardList } from "lucide-react";
import Link from "next/link";
import type { NotificationItem } from "@/lib/dashboard/types";

export interface NotificationDropdownProps {
  notifications: NotificationItem[];
  onDismiss: (id: number) => void;
  onNavigate: (item: NotificationItem) => void;
  onClose: () => void;
}

const TIPO_ICONS: Record<string, typeof Bell> = {
  alerta: AlertTriangle,
  averia: Wrench,
  informe: FileText,
  solicitud: ClipboardList,
  sistema: Info,
};

function formatRelativeTime(dateString: string): string {
  const now = Date.now();
  const date = new Date(dateString).getTime();
  const diffMs = now - date;
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) return "Ahora";
  if (diffMinutes < 60) return `Hace ${diffMinutes} min`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays === 1) return "Ayer";
  return `Hace ${diffDays} días`;
}

export function NotificationDropdown({
  notifications,
  onDismiss,
  onNavigate,
  onClose,
}: NotificationDropdownProps) {
  return (
    <motion.div
      data-testid="notifications-panel"
      role="menu"
      initial={{ opacity: 0, y: -8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.96 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="absolute right-0 top-full mt-2 w-80 rounded-xl bg-bg-elevated border border-border shadow-2xl shadow-black/40 overflow-hidden z-50"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-text-muted" />
          <span className="text-sm font-semibold text-text-primary">
            Notificaciones
          </span>
          {notifications.length > 0 && (
            <span className="inline-flex items-center justify-center h-5 min-w-[20px] rounded-full bg-red-500/10 text-red-400 text-xs font-medium px-1.5">
              {notifications.length}
            </span>
          )}
        </div>
        <button
          data-testid="notifications-close"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-bg-hover transition-colors"
          aria-label="Cerrar panel"
        >
          <X className="w-4 h-4 text-text-muted" />
        </button>
      </div>

      {/* Body */}
      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Bell className="w-8 h-8 text-text-dim mx-auto mb-2" />
            <p className="text-sm text-text-muted">No hay notificaciones</p>
          </div>
        ) : (
          <ul className="py-1">
            {notifications.map((item) => {
              const IconComponent = TIPO_ICONS[item.tipo] ?? Bell;
              return (
                <li key={item.id}>
                  <div
                    data-testid="notification-item"
                    role="button"
                    tabIndex={0}
                    onClick={() => onNavigate(item)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onNavigate(item);
                      }
                    }}
                    className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-bg-hover transition-colors group cursor-pointer"
                  >
                    <span
                      data-testid="notification-icon"
                      className="mt-0.5 flex-shrink-0"
                    >
                      <IconComponent className="w-4 h-4 text-accent-blue" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-text-primary truncate">
                        {item.mensaje}
                      </p>
                      <span className="text-xs text-text-dim mt-0.5 block">
                        {formatRelativeTime(item.fecha_creacion)}
                      </span>
                    </div>
                    <button
                      data-testid="dismiss-notification"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDismiss(item.id);
                      }}
                      className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-bg-hover transition-all flex-shrink-0"
                      aria-label="Descartar notificación"
                    >
                      <X className="w-3.5 h-3.5 text-text-dim hover:text-text-primary" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="border-t border-border-subtle p-2">
          <Link
            href="/notificaciones"
            className="block w-full text-center py-2 text-xs font-medium text-accent-blue hover:bg-bg-hover rounded-lg transition-colors"
            onClick={onClose}
          >
            Ver todas
          </Link>
        </div>
      )}
    </motion.div>
  );
}
