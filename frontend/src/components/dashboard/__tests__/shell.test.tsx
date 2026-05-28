import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Shell } from "../shell";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";
import { useSidebarStore } from "@/stores/sidebar";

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
  { label: "Vehículos", icon: "Truck", href: "/flota/vehiculos" },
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
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    useSidebarStore.setState({ isOpen: false });
  });

  /* ── Desktop behavior ── */

  describe("Desktop", () => {
    beforeEach(() => {
      originalMatchMedia = window.matchMedia;
      window.matchMedia = vi.fn().mockImplementation(() => ({
        matches: false,
        media: "(max-width: 767px)",
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));
    });

    afterEach(() => {
      window.matchMedia = originalMatchMedia;
    });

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
      renderShell("/flota/vehiculos");

      expect(screen.getByText("Dashboard")).toBeInTheDocument();
      expect(screen.getByText("Vehículos")).toBeInTheDocument();
    });

    it("marks active nav item", () => {
      renderShell("/flota/vehiculos");

      const links = screen.getAllByRole("link");
      const vehiculosLink = links.find(
        (link) => link.getAttribute("href") === "/flota/vehiculos"
      );
      expect(vehiculosLink?.className).toContain("active");
    });

    it("renders fleet status card skeleton via Sidebar", () => {
      renderShell();
      expect(screen.getByText("Flota en sitio")).toBeInTheDocument();
    });

    it("renders header with search bar", () => {
      renderShell();

      expect(
        screen.getByPlaceholderText("Buscar vehículos, mantenimientos...")
      ).toBeInTheDocument();
    });
  });

  /* ── Mobile behavior ── */

  describe("Mobile (max-width: 767px)", () => {
    beforeEach(() => {
      useSidebarStore.setState({ isOpen: false });
      originalMatchMedia = window.matchMedia;
      window.matchMedia = vi.fn().mockImplementation(() => ({
        matches: true,
        media: "(max-width: 767px)",
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));
    });

    afterEach(() => {
      window.matchMedia = originalMatchMedia;
    });

    it("does NOT render backdrop when sidebar is closed", () => {
      renderShell();

      expect(screen.queryByTestId("sidebar-backdrop")).not.toBeInTheDocument();
    });

    it("renders backdrop when sidebar is open", () => {
      useSidebarStore.setState({ isOpen: true });
      renderShell();

      const backdrop = screen.getByTestId("sidebar-backdrop");
      expect(backdrop).toBeInTheDocument();
    });

    it("calls close() when backdrop is clicked", async () => {
      const user = userEvent.setup();
      useSidebarStore.setState({ isOpen: true });
      renderShell();

      expect(useSidebarStore.getState().isOpen).toBe(true);

      await user.click(screen.getByTestId("sidebar-backdrop"));

      expect(useSidebarStore.getState().isOpen).toBe(false);
    });

    it("adds sidebar-mobile-open class to dashboard-grid when open", () => {
      useSidebarStore.setState({ isOpen: true });
      renderShell();

      const grid = document.querySelector(".dashboard-grid");
      expect(grid?.className).toContain("sidebar-mobile-open");
    });

    it("does NOT add sidebar-mobile-open class when closed", () => {
      renderShell();

      const grid = document.querySelector(".dashboard-grid");
      expect(grid?.className).not.toContain("sidebar-mobile-open");
    });

    it("backdrop has aria-hidden='true' and role='presentation'", () => {
      useSidebarStore.setState({ isOpen: true });
      renderShell();

      const backdrop = screen.getByTestId("sidebar-backdrop");
      expect(backdrop).toHaveAttribute("aria-hidden", "true");
      expect(backdrop).toHaveAttribute("role", "presentation");
    });

    it("returns focus to hamburger button when sidebar closes via backdrop", async () => {
      const user = userEvent.setup();
      useSidebarStore.setState({ isOpen: true });
      renderShell();

      expect(screen.getByTestId("sidebar-backdrop")).toBeInTheDocument();

      await user.click(screen.getByTestId("sidebar-backdrop"));

      const hamburger = screen.getByTestId("hamburger-button");
      expect(document.activeElement).toBe(hamburger);
    });

    it("returns focus to hamburger button when sidebar closes via Escape", async () => {
      const user = userEvent.setup();
      useSidebarStore.setState({ isOpen: true });
      renderShell();

      expect(screen.getByRole("dialog")).toBeInTheDocument();

      await user.keyboard("{Escape}");

      const hamburger = screen.getByTestId("hamburger-button");
      expect(document.activeElement).toBe(hamburger);
    });
  });
});
