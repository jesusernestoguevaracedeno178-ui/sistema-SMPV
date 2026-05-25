"use client";

import type { AlertaStatus } from "@/lib/alertas/types";
import { ESTADO_COLORS, ESTADO_LABELS } from "@/lib/alertas/types";

interface EstadoBadgeProps {
  estado: AlertaStatus;
}

export function EstadoBadge({ estado }: EstadoBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${ESTADO_COLORS[estado]}`}
    >
      {ESTADO_LABELS[estado]}
    </span>
  );
}
