import type { VehicleStatus } from "@/lib/vehiculos/types";

export interface EstadoBadgeProps {
  status: VehicleStatus;
}

const statusConfig: Record<
  VehicleStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  activo: {
    label: "Activo",
    dotClass: "bg-green-500",
    badgeClass: "bg-green-500/15 text-green-400",
  },
  en_taller: {
    label: "En taller",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-500/15 text-amber-400",
  },
  fuera_de_servicio: {
    label: "Fuera de servicio",
    dotClass: "bg-red-500",
    badgeClass: "bg-red-500/15 text-red-400",
  },
};

export function EstadoBadge({ status }: EstadoBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      data-testid="estado-badge"
      data-status={status}
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${config.badgeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`} />
      {config.label}
    </span>
  );
}
