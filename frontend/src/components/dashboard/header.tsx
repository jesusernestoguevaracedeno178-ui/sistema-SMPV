"use client";

import { useState, useRef, useEffect } from "react";
import { Search, Bell, Menu } from "lucide-react";
import { UserMenu } from "./user-menu";
import { NotificationDropdown } from "./notification-dropdown";
import { AnimatePresence } from "framer-motion";
import type { NotificationItem } from "@/lib/dashboard/types";
import { useSidebarStore } from "@/stores/sidebar";

export interface HeaderProps {
  notificationCount?: number;
  notifications?: NotificationItem[];
  onDismiss?: (id: number) => void;
  onNavigate?: (item: NotificationItem) => void;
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

export function Header({
  notificationCount = 3,
  notifications = [],
  onDismiss,
  onNavigate,
}: HeaderProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { isOpen, toggle } = useSidebarStore();

  // Click-outside handler
  useEffect(() => {
    if (!showDropdown) return;

    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showDropdown]);

  // Escape key handler
  useEffect(() => {
    if (!showDropdown) return;

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowDropdown(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [showDropdown]);

  function handleBellClick() {
    setShowDropdown((prev) => !prev);
  }

  function handleDismiss(id: number) {
    onDismiss?.(id);
  }

  function handleNavigate(item: NotificationItem) {
    onNavigate?.(item);
    setShowDropdown(false);
  }

  function handleCloseDropdown() {
    setShowDropdown(false);
  }

  return (
    <header className="dashboard-header">
      {/* Hamburger button (mobile only) */}
      <button
        id="hamburger-button"
        data-testid="hamburger-button"
        onClick={toggle}
        className="md:hidden p-2 rounded-xl hover:bg-bg-hover transition-colors"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Cerrar menú" : "Abrir menú"}
      >
        <Menu className="h-5 w-5 text-text-muted hover:text-text-primary transition-colors" />
      </button>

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
        <div ref={containerRef} className="relative">
          <button
            data-testid="notification-bell"
            onClick={handleBellClick}
            className="relative p-2 rounded-xl hover:bg-bg-hover transition-colors"
            aria-label="Notificaciones"
          >
            <Bell className="h-5 w-5 text-text-muted hover:text-text-primary transition-colors" />
            {notificationCount > 0 && (
              <span
                data-testid="notification-badge"
                className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] flex items-center justify-center rounded-full bg-red-500 text-xs font-bold text-text-primary px-1 shadow-lg shadow-red-500/30"
              >
                {notificationCount > 99 ? "99+" : notificationCount}
              </span>
            )}
          </button>

          {/* Dropdown */}
          <AnimatePresence>
            {showDropdown && (
              <NotificationDropdown
                notifications={notifications}
                onDismiss={handleDismiss}
                onNavigate={handleNavigate}
                onClose={handleCloseDropdown}
              />
            )}
          </AnimatePresence>
        </div>

        <UserMenu />
      </div>
    </header>
  );
}
