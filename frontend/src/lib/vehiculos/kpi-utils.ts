import type { Vehicle, VehicleKpi } from "./types";

/**
 * Compute the 6 aggregate fleet KPIs from a vehicle array.
 *
 * @param vehicles - The fleet vehicle list
 * @param referenceDate - Date to use as "today" for upcoming maintenance window
 *                        (defaults to `new Date()`, inject a fixed date for tests)
 */
export function computeFleetKpi(
  vehicles: Vehicle[],
  referenceDate: Date = new Date(),
): VehicleKpi {
  const thirtyDaysFromNow = new Date(referenceDate);
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  const vehiculosActivos = vehicles.filter((v) => v.status === "activo").length;
  const enMantenimiento = vehicles.filter((v) => v.status === "en_taller").length;
  const fueraDeServicio = vehicles.filter((v) => v.status === "fuera_de_servicio").length;

  const total = vehicles.length;

  return {
    vehiculosActivos,
    enMantenimiento,
    fueraDeServicio,
    disponibilidadOperativa:
      total > 0
        ? Math.round(
            (vehicles.filter((v) => v.availability).length / total) * 100 * 10,
          ) / 10
        : 0,
    consumoPromedio:
      total > 0
        ? Math.round(
            (vehicles.reduce((sum, v) => sum + v.fuelConsumption, 0) / total) *
              10,
          ) / 10
        : 0,
    proximosMantenimientos: vehicles.filter((v) => {
      if (!v.nextMaintenance) return false;
      const nextDate = new Date(v.nextMaintenance);
      return nextDate >= referenceDate && nextDate <= thirtyDaysFromNow;
    }).length,
  };
}
