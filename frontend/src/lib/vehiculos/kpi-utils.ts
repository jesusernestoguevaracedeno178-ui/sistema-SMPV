import type { Vehicle, VehicleKpi } from "./types";

/**
 * Compute aggregate fleet KPIs from a list of vehicles.
 * Used as a client-side fallback when the fleet KPI endpoint is unavailable.
 */
export function computeFleetKpi(vehicles: Vehicle[]): VehicleKpi {
  const total = vehicles.length;
  if (total === 0) {
    return {
      vehiculosActivos: 0,
      enMantenimiento: 0,
      fueraDeServicio: 0,
      disponibilidadOperativa: 0,
      consumoPromedio: 0,
      proximosMantenimientos: 0,
    };
  }

  let activos = 0;
  let enTaller = 0;
  let fueraDeServicio = 0;
  let sumaConsumo = 0;
  let proximosMantenimientos = 0;
  const now = new Date();

  for (const v of vehicles) {
    switch (v.status) {
      case "activo":
        activos++;
        break;
      case "en_taller":
        enTaller++;
        break;
      case "fuera_de_servicio":
        fueraDeServicio++;
        break;
    }
    sumaConsumo += v.fuelConsumption;

    if (v.nextMaintenance && new Date(v.nextMaintenance) > now) {
      proximosMantenimientos++;
    }
  }

  const disponibilidadOperativa = Math.round((activos / total) * 100);
  const consumoPromedio = +(sumaConsumo / total).toFixed(1);

  return {
    vehiculosActivos: activos,
    enMantenimiento: enTaller,
    fueraDeServicio,
    disponibilidadOperativa,
    consumoPromedio,
    proximosMantenimientos,
  };
}
