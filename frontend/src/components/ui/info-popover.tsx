"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Info } from "lucide-react";

export type MetricKey = "MTBF" | "MTTR" | "Disponibilidad";

export interface InfoPopoverProps {
  metric: MetricKey;
}

export const METRIC_DESCRIPTIONS: Record<MetricKey, string> = {
  MTBF:
    "Tiempo promedio entre fallas — indica cuántas horas transcurren, en promedio, entre una falla y la siguiente. A mayor valor, mayor confiabilidad.",
  MTTR:
    "Tiempo promedio de reparación — indica cuántas horas toma, en promedio, reparar una falla. A menor valor, mayor eficiencia en mantenimiento.",
  Disponibilidad:
    "Porcentaje del tiempo total en que el equipo está operativo. Se calcula como MTBF / (MTBF + MTTR).",
};

const popoverVariants = {
  hidden: { opacity: 0, scale: 0.95, y: -4 },
  visible: { opacity: 1, scale: 1, y: 0 },
};

export function InfoPopover({ metric }: InfoPopoverProps) {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<"bottom" | "top">("bottom");

  // ── Toggle ─────────────────────────────────────────────────────

  function toggle() {
    setOpen((prev) => !prev);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    }
  }

  // ── Outside click listener ──────────────────────────────────────

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [open]);

  // ── Adaptive positioning ────────────────────────────────────────
  // Flips to top if there's not enough space below

  useEffect(() => {
    if (!open) return;

    function checkPosition() {
      if (!popoverRef.current) return;
      const rect = popoverRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      if (spaceBelow < 160 && rect.top > 200) {
        setPosition("top");
      } else {
        setPosition("bottom");
      }
    }

    // Check after render
    requestAnimationFrame(checkPosition);
  }, [open]);

  return (
    <div ref={popoverRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={toggle}
        onKeyDown={handleKeyDown}
        aria-label={`Info sobre ${metric}`}
        className="inline-flex items-center justify-center p-0.5 rounded text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            variants={popoverVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={`absolute z-50 w-64 p-3 rounded-lg border border-border bg-[#0a0f1e] shadow-xl text-xs text-text-muted leading-relaxed ${
              position === "bottom" ? "top-full mt-1.5" : "bottom-full mb-1.5"
            } left-1/2 -translate-x-1/2`}
          >
            {METRIC_DESCRIPTIONS[metric]}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
