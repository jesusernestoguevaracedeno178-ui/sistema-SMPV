import { describe, it, expect, vi, beforeEach } from "vitest";
import { updateAveria, deleteAveria } from "../api";

const API_URL = "http://localhost:8000";

const mockToken = "test-token";

const mockAveriaApiItem = {
  id: 1,
  vehiculo: 1,
  vehiculo_matricula: "ABC123",
  vehiculo_modelo: "Hilux",
  nivel_urgencia: "alta",
  nivel_urgencia_display: "Alta",
  estado: "en_proceso",
  estado_display: "En Proceso",
  descripcion: "Test",
  fecha_reporte: "2026-01-01",
  creado_por: 1,
  creado_por_nombre: "director",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

describe("updateAveria", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends PUT request with correct data and returns mapped Averia", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockAveriaApiItem),
    } as Response);

    const result = await updateAveria(
      1,
      {
        vehiculo: 1,
        nivel_urgencia: "alta",
        descripcion: "Updated",
        estado: "en_proceso",
      },
      mockToken,
    );

    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/averias/1/`,
      expect.objectContaining({
        method: "PUT",
        headers: {
          Authorization: `Bearer ${mockToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vehiculo: 1,
          nivel_urgencia: "alta",
          descripcion: "Updated",
          estado: "en_proceso",
        }),
      }),
    );
    expect(result.id).toBe(1);
  });

  it("throws error on non-ok response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ detail: "No tienes permiso" }),
    } as Response);

    await expect(
      updateAveria(1, { vehiculo: 1, nivel_urgencia: "baja" }, mockToken),
    ).rejects.toThrow("No tienes permiso");
  });
});

describe("deleteAveria", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends DELETE request and returns void on success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
    } as Response);

    await deleteAveria(1, mockToken);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/averias/1/`,
      expect.objectContaining({
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${mockToken}`,
        },
      }),
    );
  });

  it("throws error on non-ok response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ detail: "No tienes permiso" }),
    } as Response);

    await expect(deleteAveria(1, mockToken)).rejects.toThrow(
      "No tienes permiso",
    );
  });
});
