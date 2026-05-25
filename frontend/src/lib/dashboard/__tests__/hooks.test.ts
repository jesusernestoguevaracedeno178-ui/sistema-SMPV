import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useDashboard } from "../hooks";

const mockDashboardData = {
  kpi: { totalVehicles: 42, activeAlerts: 3, pendingMaintenance: 7, completedMaintenance: 15 },
  fleetStatus: [
    { label: "Activo", count: 30 },
    { label: "En taller", count: 8 },
    { label: "Fuera de servicio", count: 4 },
  ],
  recentActivity: [
    { id: 1, type: "averia" as const, description: "Fallo en motor", vehicleId: 10, timestamp: "2026-05-23T10:00:00Z" },
  ],
  vehicles: [
    { id: 1, plate: "ABC123", model: "Model X", status: "activo", lastMaintenanceDate: "2026-04-01" },
  ],
};

describe("useDashboard", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts in loading state with no data or error", () => {
    // Never resolve — stay in loading
    (global.fetch as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useDashboard("valid_token"));

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("transitions to data state on successful fetch", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockDashboardData),
    });

    const { result } = renderHook(() => useDashboard("valid_token"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(mockDashboardData);
    expect(result.current.error).toBeNull();
  });

  it("transitions to error state on fetch failure", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ detail: "Server error" }),
    });

    const { result } = renderHook(() => useDashboard("valid_token"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toBeNull();
    expect(result.current.error).toEqual(
      expect.objectContaining({
        message: "Server error",
        status: 500,
      })
    );
  });

  it("refetches data when refetch is called", async () => {
    let callCount = 0;
    (global.fetch as ReturnType<typeof vi.fn>).mockImplementation(() => {
      callCount++;
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            ...mockDashboardData,
            kpi: { ...mockDashboardData.kpi, totalVehicles: callCount * 42 },
          }),
      });
    });

    const { result } = renderHook(() => useDashboard("valid_token"));

    await waitFor(() => {
      expect(result.current.data?.kpi.totalVehicles).toBe(42);
    });

    // Call refetch — wait for data to update
    result.current.refetch();

    await waitFor(() => {
      expect(result.current.data?.kpi.totalVehicles).toBe(84);
    });

    expect(callCount).toBe(2);
  });

  it("handles network error gracefully", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new TypeError("Network request failed")
    );

    const { result } = renderHook(() => useDashboard("valid_token"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toBeNull();
    expect(result.current.error?.message).toBe("Network request failed");
  });
});
