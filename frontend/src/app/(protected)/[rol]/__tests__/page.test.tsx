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
});
