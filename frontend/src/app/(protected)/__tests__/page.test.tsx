import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import DashboardPage from "../page";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

// Mock useAuth to return a valid token
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

// The dashboard already wraps with FleetStatusProvider via layout, but
// the page test renders it standalone — wrap with FleetStatusProvider here
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

function renderDashboard() {
  return render(
    <FleetStatusProvider>
      <DashboardPage />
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

  it("renders error banner on API failure", async () => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    // Mock fetch to reject
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Network error")
    );

    renderDashboard();

    // Wait for error state
    const errorBanner = await screen.findByTestId("error-banner");
    expect(errorBanner).toBeInTheDocument();
    expect(screen.getByText("Reintentar")).toBeInTheDocument();
  });
});
