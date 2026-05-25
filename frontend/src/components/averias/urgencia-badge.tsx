"use client";

import type { NivelUrgencia } from "@/lib/averias/types";
import { URGENCIA_COLORS, URGENCIA_LABELS } from "@/lib/averias/types";

interface UrgenciaBadgeProps {
  nivel: NivelUrgencia;
}

export function UrgenciaBadge({ nivel }: UrgenciaBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${URGENCIA_COLORS[nivel]}`}
    >
      {URGENCIA_LABELS[nivel]}
    </span>
  );
}
