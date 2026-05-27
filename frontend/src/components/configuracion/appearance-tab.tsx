"use client";

import { useTheme } from "@/lib/config/theme-context";
import { Sun, Moon } from "lucide-react";

// ─── Constants ──────────────────────────────────────────────────────────────

const FONT_SIZES = [
  { id: "small" as const, label: "Pequeño" },
  { id: "normal" as const, label: "Normal" },
  { id: "large" as const, label: "Grande" },
] as const;

// ─── Component ──────────────────────────────────────────────────────────────

export function AppearanceTab() {
  const { theme, fontSize, setTheme, setFontSize } = useTheme();

  return (
    <div className="space-y-6">
      {/* Theme Card */}
      <div className="rounded-xl border border-border bg-bg-elevated p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
          Tema
        </h3>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center gap-3 rounded-xl border px-5 py-4 transition-colors ${
              theme === "dark"
                ? "border-cyan-500/50 bg-cyan-500/10 text-accent-cyan"
                : "border-border text-text-muted hover:border-border hover:text-text-primary"
            }`}
          >
            <Moon className="h-5 w-5" />
            <span className="text-sm font-medium">Oscuro</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center gap-3 rounded-xl border px-5 py-4 transition-colors ${
              theme === "light"
                ? "border-cyan-500/50 bg-cyan-500/10 text-accent-cyan"
                : "border-border text-text-muted hover:border-border hover:text-text-primary"
            }`}
          >
            <Sun className="h-5 w-5" />
            <span className="text-sm font-medium">Claro</span>
          </button>
        </div>
      </div>

      {/* Font-size Card */}
      <div className="rounded-xl border border-border bg-bg-elevated p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
          Tamaño de fuente
        </h3>

        <div className="flex gap-3">
          {FONT_SIZES.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setFontSize(option.id)}
              className={`flex flex-col items-center gap-2 rounded-xl border px-6 py-4 transition-colors ${
                fontSize === option.id
                  ? "border-cyan-500/50 bg-cyan-500/10 text-accent-cyan"
                : "border-border text-text-muted hover:border-border hover:text-text-primary"
              }`}
            >
              <span
                className={`font-semibold ${
                  option.id === "small"
                    ? "text-sm"
                    : option.id === "large"
                      ? "text-xl"
                      : "text-base"
                }`}
              >
                Aa
              </span>
              <span className="text-xs font-medium">{option.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
