import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { ConsumoSummary } from "@/lib/vehiculos/types";

export interface ConsumoAlertaProps {
  consumo: ConsumoSummary | null;
}

export function ConsumoAlerta({ consumo }: ConsumoAlertaProps) {
  // Hidden when consumo is null (no data yet or threshold not configured)
  if (!consumo) return null;

  const isExceeded = consumo.threshold_exceeded;

  return (
    <div
      data-testid="consumo-alerta"
      data-exceeded={isExceeded}
      className={`mb-6 p-4 rounded-xl border backdrop-blur-sm flex items-center gap-3 ${
        isExceeded
          ? "bg-rose-500/10 border-rose-500/20"
          : "bg-emerald-500/10 border-emerald-500/20"
      }`}
    >
      {isExceeded ? (
        <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
      ) : (
        <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
      )}

      <div className="flex-1 min-w-0">
        {isExceeded ? (
          <>
            <p className="text-sm font-medium text-rose-200">
              Consumo excedido
            </p>
            <p className="text-xs text-rose-300/70 mt-0.5">
              El consumo acumulado ha superado el umbral establecido (
              {consumo.accumulated_total.toFixed(1)} L totales).
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-emerald-200">
              Consumo dentro del límite
            </p>
            <p className="text-xs text-emerald-300/70 mt-0.5">
              {consumo.accumulated_total.toFixed(1)} L acumulados,{" "}
              {consumo.current_stretch_liters.toFixed(1)} L en el tramo actual.
            </p>
          </>
        )}
      </div>

      <div className="text-right flex-shrink-0">
        <p
          className={`text-lg font-bold ${
            isExceeded ? "text-rose-300" : "text-emerald-300"
          }`}
        >
          {consumo.liters_per_km.toFixed(3)} L/km
        </p>
        <p className="text-xs text-white/40">
          {consumo.km_difference.toLocaleString()} km recorridos
        </p>
      </div>
    </div>
  );
}
