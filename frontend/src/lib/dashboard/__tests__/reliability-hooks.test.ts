import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useReliability } from "../hooks";

const mockReliabilityData = {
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
  ],
  global: {
    mtbf: "200.00",
    mttr: "7.50",
    disponibilidad: 96.4,
    total_horas_operacion: 1200,
    total_horas_reparacion: 45,
    total_fallas: 6,
    periodos_count: 1,
  },
};

describe("useReliability", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts in loading state with no data or error", () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockReturnValue(
      new Promise(() => {})
    );

    const { result } = renderHook(() => useReliability("valid_token"));

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("transitions to data state on successful fetch", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockReliabilityData),
    });

    const { result } = renderHook(() => useReliability("valid_token"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(mockReliabilityData);
    expect(result.current.error).toBeNull();
  });

  it("transitions to error state on fetch failure", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ detail: "Server error" }),
    });

    const { result } = renderHook(() => useReliability("valid_token"));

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
            ...mockReliabilityData,
            global: {
              ...mockReliabilityData.global,
              mtbf: callCount === 1 ? "200.00" : "400.00",
            },
          }),
      });
    });

    const { result } = renderHook(() => useReliability("valid_token"));

    await waitFor(() => {
      expect(result.current.data?.global.mtbf).toBe("200.00");
    });

    act(() => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.data?.global.mtbf).toBe("400.00");
    });

    expect(callCount).toBe(2);
  });

  it("re-fetches on dashboard:refresh CustomEvent", async () => {
    let fetchCount = 0;
    (global.fetch as ReturnType<typeof vi.fn>).mockImplementation(() => {
      fetchCount++;
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockReliabilityData),
      });
    });

    renderHook(() => useReliability("valid_token"));

    await waitFor(() => {
      expect(fetchCount).toBe(1);
    });

    // Dispatch the refresh event
    act(() => {
      window.dispatchEvent(new CustomEvent("dashboard:refresh"));
    });

    await waitFor(() => {
      expect(fetchCount).toBe(2);
    });
  });

  it("handles network error gracefully", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new TypeError("Network request failed")
    );

    const { result } = renderHook(() => useReliability("valid_token"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toBeNull();
    expect(result.current.error?.message).toBe("Network request failed");
  });

  it("does not fetch when token is null", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockReliabilityData),
    });

    const { result } = renderHook(() => useReliability(null));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.current.error?.message).toBe("No hay sesión activa");
  });
});
