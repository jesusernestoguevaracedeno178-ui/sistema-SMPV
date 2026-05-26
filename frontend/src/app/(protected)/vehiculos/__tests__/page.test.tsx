import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import VehiculosPage from "../page";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";
import * as api from "@/lib/vehiculos/api";

// Mock modules
vi.mock("@/lib/auth/context", () => ({
  useAuth: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
  usePathname: vi.fn(() => "/vehiculos"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

const mockVehicleData = {
  vehicles: [
    {
      id: 1,
      plate: "AA001AA",
      model: "Hilux",
      brand: "Toyota",
      year: 2022,
      type: "camioneta" as const,
      status: "activo" as const,
      availability: true,
      fuelConsumption: 9.5,
      lastMaintenanceDate: "2026-04-15",
      nextMaintenance: "2026-07-15",
    },
  ],
  totalCount: 1,
  totalPages: 1,
};

const mockKpi = {
  vehiculosActivos: 18,
  enMantenimiento: 8,
  fueraDeServicio: 4,
  disponibilidadOperativa: 60,
  consumoPromedio: 8.5,
  proximosMantenimientos: 5,
};

let fetchVehiculosMock: Mock;
let fetchVehiculosKpiMock: Mock;

beforeEach(() => {
  vi.useFakeTimers();

  (useAuth as Mock).mockReturnValue({
    tokens: { access: "test-token", refresh: "test-refresh" },
    user: {
      id: 1,
      username: "admin",
      email: "admin@test.com",
      full_name: "Admin User",
      first_name: "Admin",
      last_name: "User",
      rol: "director",
      rol_display: "Director",
    },
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    logout: vi.fn(),
    clearError: vi.fn(),
  });

  (useRouter as Mock).mockReturnValue({ push: vi.fn() });

  fetchVehiculosMock = vi.spyOn(api, "fetchVehiculos").mockResolvedValue(mockVehicleData);
  fetchVehiculosKpiMock = vi.spyOn(api, "fetchVehiculosKpi").mockResolvedValue(mockKpi);

  // Mock matchMedia for responsive components
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("VehiculosPage — debounce & loading split", () => {
  function renderPage() {
    return render(
      <FleetStatusProvider>
        <VehiculosPage />
      </FleetStatusProvider>,
    );
  }

  it("shows skeleton on initial load (initialLoading=true)", async () => {
    // Don't resolve the API call yet
    fetchVehiculosMock.mockImplementation(
      () =>
        new Promise(() => {
          /* never resolves */
        }),
    );
    fetchVehiculosKpiMock.mockImplementation(
      () =>
        new Promise(() => {
          /* never resolves */
        }),
    );

    renderPage();

    // Should show skeleton elements while initialLoading is true
    const skeletons = document.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows vehicle data once API resolves (initialLoading=false)", async () => {
    renderPage();

    // Wait for the API to resolve
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Vehicle plates should be visible
    expect(screen.getByText("AA001AA")).toBeInTheDocument();

    // KPI data should be visible
    expect(screen.getByText("18")).toBeInTheDocument();
  });

  it("shows searching indicator in header when refetching on search", { timeout: 10000 }, async () => {
    renderPage();

    // Wait for initial load to complete
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Verify initial load happened: vehicle data rendered
    expect(screen.getByText("AA001AA")).toBeInTheDocument();

    // Now: next API call should block (searching=true)
    fetchVehiculosMock.mockImplementation(
      () =>
        new Promise(() => {
          /* blocks — keeps searching=true */
        }),
    );

    // Type in search — triggers onSearchChange
    const searchInput = screen.getByPlaceholderText(/buscar por placa o modelo/i);
    fireEvent.change(searchInput, { target: { value: "AA" } });

    // Advance past the debounce delay (300ms)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });

    // The page currently fires search immediately (no debounce).
    // Once we add useDebounce + searching state, the indicator will appear.
    // This assertion should FAIL until the page is modified — that's RED.
    const indicator = screen.queryByTestId("searching-indicator");
    expect(indicator).toBeInTheDocument();
  });
});
