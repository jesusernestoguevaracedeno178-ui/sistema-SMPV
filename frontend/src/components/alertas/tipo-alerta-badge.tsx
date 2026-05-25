"use client";

import type { TipoAlerta } from "@/lib/alertas/types";
import { TIPO_COLORS, TIPO_LABELS } from "@/lib/alertas/types";

interface TipoAlertaBadgeProps {
  tipo: TipoAlerta;
}

export function TipoAlertaBadge({ tipo }: TipoAlertaBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TIPO_COLORS[tipo]}`}
    >
      {TIPO_LABELS[tipo]}
    </span>
  );
}
