import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchReliability } from "../api";
import type { ReliabilityData } from "../types";

const mockReliabilityData: ReliabilityData = {
  periods: [
    {
      nombre: "Ene-Mar 2025",
      horas_operacion: 1200,
      horas_reparacion: 45,
      numero_fallas: 6,
      mtbf: "200.00",
      mttr: "7.50",
      disponibilidad: 96.4,
    },
    {
      nombre: "Abr-Jun 2025",
      horas_operacion: 1100,
      horas_reparacion: 60,
      numero_fallas: 8,
      mtbf: "137.50",
      mttr: "7.50",
      disponibilidad: 94.8,
    },
  ],
  global: {
    mtbf: "164.29",
    mttr: "7.50",
    disponibilidad: 95.6,
    total_horas_operacion: 2300,
    total_horas_reparacion: 105,
    total_fallas: 14,
    periodos_count: 2,
  },
};

describe("fetchReliability", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("makes a GET request to /api/dashboard/reliability/ with the JWT Bearer header", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockReliabilityData),
    });

    const result = await fetchReliability("jwt_token_abc");

    expect(result).toEqual(mockReliabilityData);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/dashboard/reliability/"),
      expect.objectContaining({
        method: "GET",
        headers: {
          Authorization: "Bearer jwt_token_abc",
          "Content-Type": "application/json",
        },
      })
    );
  });

  it("parses periods array correctly", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockReliabilityData),
    });

    const result = await fetchReliability("token");
    expect(result.periods).toHaveLength(2);
    expect(result.periods[0].nombre).toBe("Ene-Mar 2025");
    expect(result.periods[1].mtbf).toBe("137.50");
  });

  it("parses global indicators correctly", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockReliabilityData),
    });

    const result = await fetchReliability("token");
    expect(result.global.mtbf).toBe("164.29");
    expect(result.global.disponibilidad).toBe(95.6);
    expect(result.global.total_fallas).toBe(14);
    expect(result.global.periodos_count).toBe(2);
  });

  it("handles empty periods array", async () => {
    const emptyData: ReliabilityData = {
      periods: [],
      global: {
        mtbf: null,
        mttr: null,
        disponibilidad: 100.0,
        total_horas_operacion: 0,
        total_horas_reparacion: 0,
        total_fallas: 0,
        periodos_count: 0,
      },
    };
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(emptyData),
    });

    const result = await fetchReliability("token");
    expect(result.periods).toHaveLength(0);
    expect(result.global.mtbf).toBeNull();
    expect(result.global.disponibilidad).toBe(100.0);
  });

  it("handles null mtbf/mttr values (zero failures)", async () => {
    const zeroFailuresData: ReliabilityData = {
      periods: [
        {
          nombre: "Periodo sin fallas",
          horas_operacion: 500,
          horas_reparacion: 0,
          numero_fallas: 0,
          mtbf: null,
          mttr: null,
          disponibilidad: 100.0,
        },
      ],
      global: {
        mtbf: null,
        mttr: null,
        disponibilidad: 100.0,
        total_horas_operacion: 500,
        total_horas_reparacion: 0,
        total_fallas: 0,
        periodos_count: 1,
      },
    };
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(zeroFailuresData),
    });

    const result = await fetchReliability("token");
    expect(result.periods[0].mtbf).toBeNull();
    expect(result.periods[0].mttr).toBeNull();
    expect(result.global.mtbf).toBeNull();
  });

  it("throws DashboardApiError on 401 response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ detail: "Token inválido o expirado" }),
    });

    await expect(fetchReliability("bad_token")).rejects.toMatchObject({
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

    await expect(fetchReliability("any_token")).rejects.toMatchObject({
      message: "Error al obtener datos de confiabilidad",
      status: 500,
    });
  });

  it("throws on network error", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new TypeError("Network request failed")
    );

    await expect(fetchReliability("any_token")).rejects.toThrow(
      "Network request failed"
    );
  });
});
