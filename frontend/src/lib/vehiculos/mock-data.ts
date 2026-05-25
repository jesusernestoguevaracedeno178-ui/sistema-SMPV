import type { Vehicle, VehicleStatus, VehicleType } from "./types";

/** Deterministic set of 30 vehicles spanning all statuses and types. */
const ALL_VEHICLES: Vehicle[] = [
  // ── Activo ──────────────────────────────────────────
  { id: 1, plate: "AA001AA", model: "Hilux", brand: "Toyota", year: 2022, type: "camioneta", status: "activo", availability: true, fuelConsumption: 9.5, lastMaintenanceDate: "2026-04-15", nextMaintenance: "2026-07-15" },
  { id: 2, plate: "AB002BB", model: "Ranger", brand: "Ford", year: 2023, type: "camioneta", status: "activo", availability: true, fuelConsumption: 10.2, lastMaintenanceDate: "2026-03-10", nextMaintenance: "2026-06-10" },
  { id: 3, plate: "AC003CC", model: "Amarok", brand: "Volkswagen", year: 2021, type: "camioneta", status: "activo", availability: true, fuelConsumption: 9.8, lastMaintenanceDate: "2026-02-20", nextMaintenance: "2026-05-20" },
  { id: 4, plate: "AD004DD", model: "Corolla", brand: "Toyota", year: 2024, type: "sedan", status: "activo", availability: true, fuelConsumption: 6.5, lastMaintenanceDate: "2026-05-01", nextMaintenance: "2026-08-01" },
  { id: 5, plate: "AE005EE", model: "Cronos", brand: "Fiat", year: 2023, type: "sedan", status: "activo", availability: true, fuelConsumption: 6.8, lastMaintenanceDate: "2026-04-25", nextMaintenance: "2026-07-25" },
  { id: 6, plate: "AF006FF", model: "S10", brand: "Chevrolet", year: 2022, type: "camioneta", status: "activo", availability: true, fuelConsumption: 10.5, lastMaintenanceDate: "2026-01-12", nextMaintenance: "2026-04-12" },
  { id: 7, plate: "AG007GG", model: "Tucson", brand: "Hyundai", year: 2023, type: "suv", status: "activo", availability: true, fuelConsumption: 7.8, lastMaintenanceDate: "2026-03-30", nextMaintenance: "2026-06-30" },
  { id: 8, plate: "AH008HH", model: "Sandero", brand: "Renault", year: 2021, type: "sedan", status: "activo", availability: true, fuelConsumption: 6.2, lastMaintenanceDate: "2026-02-14", nextMaintenance: "2026-05-14" },
  { id: 9, plate: "AI009II", model: "Frontier", brand: "Nissan", year: 2024, type: "camioneta", status: "activo", availability: true, fuelConsumption: 9.9, lastMaintenanceDate: "2026-05-10", nextMaintenance: "2026-08-10" },
  { id: 10, plate: "AJ010JJ", model: "Onix", brand: "Chevrolet", year: 2023, type: "sedan", status: "activo", availability: true, fuelConsumption: 6.0, lastMaintenanceDate: "2026-04-05", nextMaintenance: "2026-07-05" },
  { id: 11, plate: "AK011KK", model: "Gol", brand: "Volkswagen", year: 2020, type: "sedan", status: "activo", availability: true, fuelConsumption: 6.4, lastMaintenanceDate: "2026-01-28", nextMaintenance: "2026-04-28" },
  { id: 12, plate: "AL012LL", model: "Duster", brand: "Renault", year: 2022, type: "suv", status: "activo", availability: true, fuelConsumption: 8.2, lastMaintenanceDate: "2026-03-15", nextMaintenance: "2026-06-15" },
  { id: 13, plate: "AM013MM", model: "Toro", brand: "Fiat", year: 2024, type: "camioneta", status: "activo", availability: true, fuelConsumption: 9.2, lastMaintenanceDate: "2026-05-05", nextMaintenance: "2026-08-05" },
  { id: 14, plate: "AN014NN", model: "F-150", brand: "Ford", year: 2021, type: "pickup", status: "activo", availability: true, fuelConsumption: 13.0, lastMaintenanceDate: "2026-02-28", nextMaintenance: "2026-05-28" },
  { id: 15, plate: "AO015OO", model: "Etios", brand: "Toyota", year: 2020, type: "sedan", status: "activo", availability: true, fuelConsumption: 5.8, lastMaintenanceDate: "2026-01-10", nextMaintenance: "2026-04-10" },
  { id: 16, plate: "AP016PP", model: "HB20", brand: "Hyundai", year: 2023, type: "sedan", status: "activo", availability: true, fuelConsumption: 6.3, lastMaintenanceDate: "2026-04-20", nextMaintenance: "2026-07-20" },
  { id: 17, plate: "AQ017QQ", model: "Versa", brand: "Nissan", year: 2022, type: "sedan", status: "activo", availability: true, fuelConsumption: 6.1, lastMaintenanceDate: "2026-03-08", nextMaintenance: "2026-06-08" },
  { id: 18, plate: "AR018RR", model: "Focus", brand: "Ford", year: 2021, type: "sedan", status: "activo", availability: false, fuelConsumption: 7.0, lastMaintenanceDate: "2026-04-12", nextMaintenance: "2026-07-12" },
  // ── En taller ────────────────────────────────────────
  { id: 19, plate: "AS019SS", model: "Hilux", brand: "Toyota", year: 2020, type: "camioneta", status: "en_taller", availability: false, fuelConsumption: 9.7, lastMaintenanceDate: "2026-02-10", nextMaintenance: "2026-05-10" },
  { id: 20, plate: "AT020TT", model: "Ranger", brand: "Ford", year: 2021, type: "camioneta", status: "en_taller", availability: false, fuelConsumption: 10.4, lastMaintenanceDate: "2026-01-05", nextMaintenance: "2026-04-05" },
  { id: 21, plate: "AU021UU", model: "Amarok", brand: "Volkswagen", year: 2022, type: "camioneta", status: "en_taller", availability: false, fuelConsumption: 10.0, lastMaintenanceDate: "2026-03-22", nextMaintenance: "2026-06-22" },
  { id: 22, plate: "AV022VV", model: "Strada", brand: "Fiat", year: 2023, type: "camioneta", status: "en_taller", availability: false, fuelConsumption: 8.5, lastMaintenanceDate: "2026-04-30", nextMaintenance: "2026-07-30" },
  { id: 23, plate: "AW023WW", model: "Corolla", brand: "Toyota", year: 2021, type: "sedan", status: "en_taller", availability: false, fuelConsumption: 6.6, lastMaintenanceDate: "2025-12-15", nextMaintenance: "2026-03-15" },
  { id: 24, plate: "AX024XX", model: "S10", brand: "Chevrolet", year: 2020, type: "camioneta", status: "en_taller", availability: false, fuelConsumption: 10.8, lastMaintenanceDate: "2026-01-20", nextMaintenance: "2026-04-20" },
  { id: 25, plate: "AY025YY", model: "Tucson", brand: "Hyundai", year: 2022, type: "suv", status: "en_taller", availability: false, fuelConsumption: 8.0, lastMaintenanceDate: "2026-02-28", nextMaintenance: "2026-05-28" },
  { id: 26, plate: "AZ026ZZ", model: "Kangoo", brand: "Renault", year: 2021, type: "camioneta", status: "en_taller", availability: false, fuelConsumption: 7.5, lastMaintenanceDate: "2026-03-05", nextMaintenance: "2026-06-05" },
  // ── Fuera de servicio ────────────────────────────────
  { id: 27, plate: "BA027AA", model: "Gol", brand: "Volkswagen", year: 2018, type: "sedan", status: "fuera_de_servicio", availability: false, fuelConsumption: 6.7, lastMaintenanceDate: "2025-08-10", nextMaintenance: "2025-11-10" },
  { id: 28, plate: "BB028BB", model: "Cronos", brand: "Fiat", year: 2019, type: "sedan", status: "fuera_de_servicio", availability: false, fuelConsumption: 7.0, lastMaintenanceDate: "2025-06-20", nextMaintenance: "2025-09-20" },
  { id: 29, plate: "BC029CC", model: "Frontier", brand: "Nissan", year: 2017, type: "camioneta", status: "fuera_de_servicio", availability: false, fuelConsumption: 11.2, lastMaintenanceDate: "2025-04-15", nextMaintenance: "2025-07-15" },
  { id: 30, plate: "BD030DD", model: "Duster", brand: "Renault", year: 2018, type: "suv", status: "fuera_de_servicio", availability: false, fuelConsumption: 8.5, lastMaintenanceDate: "2025-09-01", nextMaintenance: "2025-12-01" },
];

/**
 * Generate `n` deterministic mock vehicles.
 * Always returns the same data for the same `n`.
 */
export function generateMockVehicles(n: number = 30): Vehicle[] {
  return ALL_VEHICLES.slice(0, Math.min(n, ALL_VEHICLES.length));
}
