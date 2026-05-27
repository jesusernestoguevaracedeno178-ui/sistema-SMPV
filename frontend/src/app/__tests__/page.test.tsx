import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";
import Home from "../page";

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

function renderDashboard() {
  return render(
    <FleetStatusProvider>
      <Home />
    </FleetStatusProvider>,
  );
}

describe("DashboardPage", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: null,
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    // Mock fetch to never resolve (stay in loading state)
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the MUNI FLOTA branding via Sidebar", () => {
    renderDashboard();

    expect(screen.getByText("MUNI FLOTA")).toBeInTheDocument();
  });

  it("renders search bar", () => {
    renderDashboard();

    expect(
      screen.getByPlaceholderText("Buscar vehículos, mantenimientos...")
    ).toBeInTheDocument();
  });

  it("handles null user without error (fallback)", () => {
    // Default mock already has user: null
    expect(() => renderDashboard()).not.toThrow();
  });

  it("renders skeleton loading section titles", () => {
    renderDashboard();

    // Skeleton sections should have descriptive headings/placeholders
    expect(screen.getByText("Indicadores Clave")).toBeInTheDocument();
    expect(screen.getByText("Gráficos")).toBeInTheDocument();
    expect(screen.getAllByText("Vehículos").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Actividad Reciente")).toBeInTheDocument();
  });

  it("renders skeleton placeholder elements for KPIs", () => {
    const { container } = renderDashboard();

    // Should have skeleton elements in the KPI section
    const skeletonElements = container.querySelectorAll(".skeleton");
    expect(skeletonElements.length).toBeGreaterThanOrEqual(4);
  });

  it("renders sidebar navigation items", () => {
    renderDashboard();

    // Main nav items should be present (some may appear in both nav and section headings)
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    const vehiculosElements = screen.getAllByText("Vehículos");
    expect(vehiculosElements.length).toBeGreaterThanOrEqual(1);
    expect(vehiculosElements[0].tagName).toBe("SPAN"); // nav label is a span
    expect(screen.getByText("Mantenimientos")).toBeInTheDocument();
  });

  it("renders fleet status in sidebar", () => {
    renderDashboard();

    expect(screen.getByText("Flota en sitio")).toBeInTheDocument();
  });

  it("renders the structured layout with content area", () => {
    renderDashboard();

    const contentArea = screen.getByTestId("dashboard-content");
    expect(contentArea).toBeInTheDocument();
  });
});
