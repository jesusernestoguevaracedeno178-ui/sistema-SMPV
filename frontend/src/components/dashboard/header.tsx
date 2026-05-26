"use client";

import { Search, Bell } from "lucide-react";
import { UserMenu } from "./user-menu";

export interface HeaderProps {
  notificationCount?: number;
}

function getFormattedDate(): string {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  return now.toLocaleDateString("es-ES", options);
}

export function Header({ notificationCount = 3 }: HeaderProps) {
  return (
    <header className="dashboard-header">
      {/* Left: Search */}
      <div
        data-testid="search-container"
        className="relative flex-1 max-w-md"
      >
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-dim" />
        <input
          type="text"
          placeholder="Buscar vehículos, mantenimientos..."
          className="w-full rounded-xl bg-bg-elevated border border-border pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-dim focus:outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all duration-200"
        />
      </div>

      {/* Right: Date, Status, Notifications, User */}
      <div className="flex items-center gap-5">
        {/* Current Date */}
        <div
          data-testid="current-date"
          className="text-sm text-text-muted hidden md:block capitalize"
        >
          {getFormattedDate()}
        </div>

        {/* System Status */}
        <div
          data-testid="system-status"
          className="flex items-center gap-2 text-xs text-text-muted"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="hidden sm:inline">Sistema operativo</span>
        </div>

        {/* Notification Bell */}
        <button
          data-testid="notification-bell"
          className="relative p-2 rounded-xl hover:bg-bg-hover transition-colors"
          aria-label="Notificaciones"
        >
          <Bell className="h-5 w-5 text-text-muted hover:text-text-primary transition-colors" />
          {notificationCount > 0 && (
            <span
              data-testid="notification-badge"
              className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] flex items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-text-primary px-1 shadow-lg shadow-red-500/30"
            >
              {notificationCount > 99 ? "99+" : notificationCount}
            </span>
          )}
        </button>

        <UserMenu />
      </div>
    </header>
  );
}
