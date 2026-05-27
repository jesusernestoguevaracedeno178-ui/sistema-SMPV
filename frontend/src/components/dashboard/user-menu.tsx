"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut } from "lucide-react";

export function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Click-outside handler: mousedown + touchstart
  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [open]);

  // Escape key handler
  useEffect(() => {
    if (!open) return;

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  if (!user) return null;

  const initials = user.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  function handleToggle() {
    setOpen((prev) => !prev);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
  }

  function handleLogout() {
    logout();
    router.push("/login");
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        data-testid="user-menu-trigger"
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-3 pl-3 border-l border-border"
      >
        <div
          data-testid="user-menu-avatar"
          className="h-9 w-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-xs font-bold text-text-primary shadow-lg shadow-cyan-500/20 flex-shrink-0"
        >
          {initials}
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            data-testid="user-menu-panel"
            role="menu"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-bg-elevated border border-border shadow-2xl shadow-black/40 overflow-hidden z-50"
          >
            {/* User Info Section */}
            <div className="px-4 py-3 border-b border-border-subtle">
              <p
                data-testid="user-menu-full-name"
                className="text-sm font-semibold text-text-primary"
              >
                {user.full_name}
              </p>
              <p
                data-testid="user-menu-email"
                className="text-xs text-text-muted mt-0.5"
              >
                {user.email}
              </p>
              <span
                data-testid="user-menu-role"
                className="inline-block mt-2 px-2 py-0.5 text-xs font-medium rounded-full bg-accent-blue/10 text-accent-blue border border-accent-blue/20"
              >
                {user.rol_display}
              </span>
            </div>

            {/* Actions Section */}
            <div className="p-1">
              <button
                data-testid="user-menu-logout"
                role="menuitem"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-text-muted hover:text-text-primary hover:bg-bg-hover rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
