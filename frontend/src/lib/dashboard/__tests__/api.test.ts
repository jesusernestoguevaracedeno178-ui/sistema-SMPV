import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchDashboard, normalizeVehicleStatus } from "../api";

describe("fetchDashboard", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("makes a GET request to /api/dashboard/ with the JWT Bearer header", async () => {
    const mockData = {
      kpi: { totalVehicles: 42, activeAlerts: 3, pendingMaintenance: 7, completedMaintenance: 15 },
      fleetStatus: [
        { label: "Activo", count: 30 },
        { label: "En taller", count: 8 },
        { label: "Fuera de servicio", count: 4 },
      ],
      recentActivity: [],
      vehicles: [],
    };
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    });

    const result = await fetchDashboard("jwt_token_abc");

    expect(result).toEqual(mockData);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/dashboard/"),
      expect.objectContaining({
        method: "GET",
        headers: {
          Authorization: "Bearer jwt_token_abc",
          "Content-Type": "application/json",
        },
      })
    );
  });

  it("throws DashboardApiError on 401 response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ detail: "Token inválido o expirado" }),
    });

    await expect(fetchDashboard("bad_token")).rejects.toMatchObject({
      message: "Token inválido o expirado",
      status: 401,
    });
  });

  it("throws with default message when error body is not JSON", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error("Not JSON")),
    });

    await expect(fetchDashboard("any_token")).rejects.toMatchObject({
      message: "Error al obtener datos del dashboard",
      status: 500,
    });
  });

  it("throws on network error", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new TypeError("Network request failed")
    );

    await expect(fetchDashboard("any_token")).rejects.toThrow("Network request failed");
  });

  it("throws DashboardApiError on 403 response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 403,
      json: () => Promise.resolve({ detail: "No autorizado" }),
    });

    await expect(fetchDashboard("insufficient_token")).rejects.toMatchObject({
      message: "No autorizado",
      status: 403,
    });
  });
});

describe("normalizeVehicleStatus", () => {
  it('maps "Activo" to "activo"', () => {
    expect(normalizeVehicleStatus("Activo")).toBe("activo");
  });

  it('maps "En Taller" to "en_taller"', () => {
    expect(normalizeVehicleStatus("En Taller")).toBe("en_taller");
  });

  it('maps "Fuera de Servicio" to "fuera_de_servicio"', () => {
    expect(normalizeVehicleStatus("Fuera de Servicio")).toBe("fuera_de_servicio");
  });

  it("passes through unknown status unchanged", () => {
    expect(normalizeVehicleStatus("Unknown")).toBe("Unknown");
  });

  it("passes through already-normalized status unchanged", () => {
    expect(normalizeVehicleStatus("activo")).toBe("activo");
  });
});

describe("fetchDashboard status normalization", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("normalizes vehicle statuses from display values to internal keys", async () => {
    const rawVehicles = [
      { id: 1, plate: "ABC123", model: "Hilux", status: "Activo", lastMaintenanceDate: null },
      { id: 2, plate: "DEF456", model: "Ranger", status: "En Taller", lastMaintenanceDate: null },
      { id: 3, plate: "GHI789", model: "S10", status: "Fuera de Servicio", lastMaintenanceDate: null },
    ];
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        kpi: { totalVehicles: 3, activeAlerts: 0, pendingMaintenance: 0, completedMaintenance: 0 },
        fleetStatus: [],
        recentActivity: [],
        vehicles: rawVehicles,
      }),
    });

    const result = await fetchDashboard("token");

    expect(result.vehicles[0].status).toBe("activo");
    expect(result.vehicles[1].status).toBe("en_taller");
    expect(result.vehicles[2].status).toBe("fuera_de_servicio");
  });

  it("preserves unknown status values unchanged", async () => {
    const rawVehicles = [
      { id: 1, plate: "XYZ", model: "Test", status: "UnknownStatus", lastMaintenanceDate: null },
    ];
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        kpi: { totalVehicles: 1, activeAlerts: 0, pendingMaintenance: 0, completedMaintenance: 0 },
        fleetStatus: [],
        recentActivity: [],
        vehicles: rawVehicles,
      }),
    });

    const result = await fetchDashboard("token");

    expect(result.vehicles[0].status).toBe("UnknownStatus");
  });
});
