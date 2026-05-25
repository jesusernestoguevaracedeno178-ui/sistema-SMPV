import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Shell } from "../shell";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

// Mock useAuth for UserMenu
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      username: "cmendoza",
      email: "carlos@example.com",
      rol: "admin",
      first_name: "Carlos",
      last_name: "Mendoza",
      full_name: "Carlos Mendoza",
      rol_display: "Administrador de Flota",
    },
    logout: vi.fn(),
    tokens: { access: "test", refresh: "test" },
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    clearError: vi.fn(),
  }),
}));

const mockNavItems = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
];

function renderShell(activeItem?: string) {
  return render(
    <FleetStatusProvider>
      <Shell
        navItems={mockNavItems}
        activeItem={activeItem}
      >
        <div>Content</div>
      </Shell>
    </FleetStatusProvider>,
  );
}

describe("Shell", () => {
  it("renders MUNI FLOTA branding", () => {
    renderShell();

    expect(screen.getByText("MUNI FLOTA")).toBeInTheDocument();
  });

  it("renders children in the content area", () => {
    renderShell();

    const contentArea = screen.getByTestId("dashboard-content");
    expect(contentArea).toBeInTheDocument();
    expect(screen.getByText("Content")).toBeInTheDocument();
  });

  it("renders sidebar navigation items", () => {
    renderShell("/vehiculos");

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Vehículos")).toBeInTheDocument();
  });

  it("marks active nav item", () => {
    renderShell("/vehiculos");

    const links = screen.getAllByRole("link");
    const vehiculosLink = links.find(
      (link) => link.getAttribute("href") === "/vehiculos"
    );
    expect(vehiculosLink?.className).toContain("active");
  });

  it("renders fleet status card skeleton via Sidebar", () => {
    renderShell();
    // The fleet status card title is always rendered (even before data)
    expect(screen.getByText("Flota en sitio")).toBeInTheDocument();
  });

  it("renders header with search bar", () => {
    renderShell();

    expect(
      screen.getByPlaceholderText("Buscar vehículos, mantenimientos...")
    ).toBeInTheDocument();
  });
});
