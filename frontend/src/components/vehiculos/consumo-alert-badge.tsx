import { AlertTriangle, CheckCircle2 } from "lucide-react";

export interface ConsumoAlertBadgeProps {
  excedeLimite: boolean;
  message?: string;
}

/**
 * Small colored badge indicating whether a vehicle exceeds its monthly
 * consumption limit. Renders alongside the vehicle name in the detail modal.
 */
export function ConsumoAlertBadge({ excedeLimite, message }: ConsumoAlertBadgeProps) {
  return (
    <span
      data-testid="consumo-alert-badge"
      data-exceeded={excedeLimite}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
        excedeLimite
          ? "bg-rose-500/15 text-rose-300 border border-rose-500/20"
          : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/20"
      }`}
    >
      {excedeLimite ? (
        <AlertTriangle className="w-3.5 h-3.5" />
      ) : (
        <CheckCircle2 className="w-3.5 h-3.5" />
      )}
      {message ?? (excedeLimite ? "Límite excedido" : "Dentro del límite")}
    </span>
  );
}
