import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import Home from "../page";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

// Mock useAuth to return a valid token
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockReliabilityData = {
  periods: [
    { nombre: "Ene-Mar", horas_operacion: 1000, horas_reparacion: 50, numero_fallas: 5, mtbf: "200.00", mttr: "10.00", disponibilidad: 95.2 },
    { nombre: "Abr-Jun", horas_operacion: 1200, horas_reparacion: 60, numero_fallas: 6, mtbf: "200.00", mttr: "10.00", disponibilidad: 95.0 },
  ],
  global: {
    mtbf: "200.00",
    mttr: "10.00",
    disponibilidad: 95.1,
    total_horas_operacion: 2200,
    total_horas_reparacion: 110,
    total_fallas: 11,
    periodos_count: 2,
  },
};

function renderPage() {
  return render(
    <FleetStatusProvider>
      <Home />
    </FleetStatusProvider>
  );
}

describe("DashboardPage — Reliability Integration", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: { rol: "director", full_name: "Test User", email: "test@test.com" },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    // Mock fetch: first call = dashboard, second call = reliability
    let callCount = 0;
    global.fetch = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        // Dashboard endpoint - return minimal data
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            kpi: { totalVehicles: 10, activeAlerts: 2, pendingMaintenance: 3, completedMaintenance: 5 },
            fleetStatus: [],
            recentActivity: [],
            vehicles: [],
            consumoMensual: [],
          }),
        });
      }
      // Reliability endpoint
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockReliabilityData),
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders reliability section title when data loads", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Confiabilidad")).toBeInTheDocument();
    });
  });

  it("renders three chart titles from reliability data", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("MTBF por Periodo")).toBeInTheDocument();
      expect(screen.getByText("MTTR por Periodo")).toBeInTheDocument();
      expect(screen.getByText("Disponibilidad por Periodo")).toBeInTheDocument();
    });
  });

  it("renders reliability global cards with values", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("MTBF Global")).toBeInTheDocument();
      expect(screen.getByText("MTTR Global")).toBeInTheDocument();
      expect(screen.getByText("Disponibilidad Global")).toBeInTheDocument();
    });
  });

  it("renders periods table with period names", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Confiabilidad por Periodo")).toBeInTheDocument();
      expect(screen.getByText("Ene-Mar")).toBeInTheDocument();
      expect(screen.getByText("Abr-Jun")).toBeInTheDocument();
    });
  });

  it("re-fetches reliability data on dashboard:refresh event", async () => {

    renderPage();

    // Wait for initial data
    await waitFor(() => {
      expect(screen.getByText("Confiabilidad")).toBeInTheDocument();
    });

    const initialFetchCount = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.length;

    // Dispatch refresh event
    act(() => {
      window.dispatchEvent(new CustomEvent("dashboard:refresh"));
    });

    // Wait for re-fetch — should trigger additional fetch calls
    await waitFor(() => {
      const newCount = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.length;
      expect(newCount).toBeGreaterThanOrEqual(initialFetchCount + 1);
    });
  });
});

describe("DashboardPage — Consumo Mensual Chart", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: { rol: "director", full_name: "Test User", email: "test@test.com" },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    // Mock fetch with populated consumoMensual data
    let callCount = 0;
    global.fetch = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            kpi: { totalVehicles: 10, activeAlerts: 2, pendingMaintenance: 3, completedMaintenance: 5 },
            fleetStatus: [],
            recentActivity: [],
            vehicles: [],
            consumoMensual: [
              { month: "Ene", consumo: 150 },
              { month: "Feb", consumo: 135 },
              { month: "Mar", consumo: 180 },
            ],
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockReliabilityData),
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders 'Consumo Mensual' chart title from dashboard data", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Consumo Mensual")).toBeInTheDocument();
    });
  });

  it("renders chart with consumo mensual data (recharts wrapper present)", async () => {
    const { container } = renderPage();

    // Wait for the Consumo Mensual header (our fixed chart)
    await waitFor(() => {
      expect(screen.getByText("Consumo Mensual")).toBeInTheDocument();
    });

    // Verify recharts wrapper rendered (proves chart rendered with data, not empty state)
    const wrappers = container.querySelectorAll(".recharts-wrapper");
    expect(wrappers.length).toBeGreaterThanOrEqual(1);
  });
});
