import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Sidebar } from "../sidebar";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";
import { useSidebarStore } from "@/stores/sidebar";

const mockNavItems = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/flota/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/flota/mantenimientos" },
  { label: "Reportes de averías", icon: "AlertTriangle", href: "/flota/reportes-averias" },
  { label: "Alertas preventivas", icon: "Bell", href: "/flota/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/flota/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/flota/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/flota/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/flota/reportes" },
  { label: "Configuración", icon: "Settings", href: "/flota/configuracion" },
];

function renderSidebar(props?: { collapsed?: boolean }) {
  return render(
    <FleetStatusProvider>
      <Sidebar
        navItems={mockNavItems}
        activeItem="/"
        collapsed={props?.collapsed}
      />
    </FleetStatusProvider>,
  );
}

function renderSidebarWithActive(activeItem: string) {
  return render(
    <FleetStatusProvider>
      <Sidebar
        navItems={mockNavItems}
        activeItem={activeItem}
      />
    </FleetStatusProvider>,
  );
}

function renderCollapsedSidebar() {
  return render(
    <FleetStatusProvider>
      <Sidebar
        navItems={mockNavItems}
        activeItem="/"
        collapsed
      />
    </FleetStatusProvider>,
  );
}

describe("Sidebar", () => {
  let originalMatchMedia: typeof window.matchMedia;

  /* ── Desktop behavior (matchMedia returns false) ── */

  describe("Desktop (default viewport)", () => {
    beforeEach(() => {
      useSidebarStore.setState({ isOpen: false });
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

    it("renders the MUNI FLOTA logo and subtitle", () => {
      renderSidebar();

      expect(screen.getByText("MUNI FLOTA")).toBeInTheDocument();
      expect(
        screen.getByText("Sistema de Mantenimiento Preventivo Municipal")
      ).toBeInTheDocument();
    });

    it("renders all navigation items for director", () => {
      render(
        <FleetStatusProvider>
          <Sidebar navItems={mockNavItems} activeItem="/" userRol="director" />
        </FleetStatusProvider>,
      );

      mockNavItems.forEach((item) => {
        expect(screen.getByText(item.label)).toBeInTheDocument();
      });
    });

    it("marks the active item with active class", () => {
      renderSidebarWithActive("/flota/vehiculos");

      const allLinks = screen.getAllByRole("link");
      const vehiculosLink = allLinks.find(
        (link) => link.getAttribute("href") === "/flota/vehiculos"
      );
      expect(vehiculosLink).toBeTruthy();
      expect(vehiculosLink!.className).toContain("active");
    });

    it("normalizes legacy un-prefixed activeItem", () => {
      renderSidebarWithActive("/vehiculos");

      const allLinks = screen.getAllByRole("link");
      const vehiculosLink = allLinks.find(
        (link) => link.getAttribute("href") === "/flota/vehiculos"
      );
      expect(vehiculosLink).toBeTruthy();
      expect(vehiculosLink!.className).toContain("active");
    });

    it("renders fleet status card skeleton when no data published yet", () => {
      renderSidebar();

      expect(screen.getByText("Flota en sitio")).toBeInTheDocument();
      expect(screen.queryByTestId("fleet-total")).not.toBeInTheDocument();
    });

    it("renders all 10 nav items with correct hrefs for director", () => {
      render(
        <FleetStatusProvider>
          <Sidebar navItems={mockNavItems} activeItem="/" userRol="director" />
        </FleetStatusProvider>,
      );

      const links = screen.getAllByRole("link");
      mockNavItems.forEach((item) => {
        const matchingLink = links.find(
          (link) => link.getAttribute("href") === item.href
        );
        expect(matchingLink).toBeTruthy();
      });
    });

    it("applies collapsed class when collapsed prop is true", () => {
      renderCollapsedSidebar();

      expect(screen.queryByText("MUNI FLOTA")).not.toBeInTheDocument();
      expect(
        screen.queryByText("Sistema de Mantenimiento Preventivo Municipal")
      ).not.toBeInTheDocument();
    });

    it("renders empty nav items gracefully", () => {
      render(
        <FleetStatusProvider>
          <Sidebar
            navItems={[]}
            activeItem="/"
          />
        </FleetStatusProvider>,
      );

      const links = screen.queryAllByRole("link");
      expect(links).toHaveLength(0);
      expect(screen.getByText("MUNI FLOTA")).toBeInTheDocument();
    });

    describe("Role-based nav filtering — NAV_ACCESS_CONFIG driven", () => {
      it("shows all nav items when no NAV_ACCESS_CONFIG entry exists for the route", () => {
        render(
          <FleetStatusProvider>
            <Sidebar
              navItems={mockNavItems}
              activeItem="/"
              userRol="economico"
            />
          </FleetStatusProvider>,
        );

        expect(screen.getByText("Dashboard")).toBeInTheDocument();
        expect(screen.getByText("Vehículos")).toBeInTheDocument();
        expect(screen.getByText("Mantenimientos")).toBeInTheDocument();
        expect(screen.getByText("Piezas y repuestos")).toBeInTheDocument();
      });

      it("hides Usuarios y roles for non-director role", () => {
        render(
          <FleetStatusProvider>
            <Sidebar
              navItems={mockNavItems}
              activeItem="/"
              userRol="operador"
            />
          </FleetStatusProvider>,
        );

        expect(screen.queryByText("Usuarios y roles")).not.toBeInTheDocument();
        expect(screen.getByText("Vehículos")).toBeInTheDocument();
      });

      it("shows Usuarios y roles for director role", () => {
        render(
          <FleetStatusProvider>
            <Sidebar
              navItems={mockNavItems}
              activeItem="/"
              userRol="director"
            />
          </FleetStatusProvider>,
        );

        expect(screen.getByText("Usuarios y roles")).toBeInTheDocument();
      });

      it("hides restricted nav items when userRol is not provided (loading state)", () => {
        render(
          <FleetStatusProvider>
            <Sidebar
              navItems={mockNavItems}
              activeItem="/"
            />
          </FleetStatusProvider>,
        );

        expect(screen.getByText("Dashboard")).toBeInTheDocument();
        expect(screen.getByText("Vehículos")).toBeInTheDocument();
        expect(screen.queryByText("Usuarios y roles")).not.toBeInTheDocument();
      });
    });
  });

  /* ── Mobile behavior (matchMedia returns true) ── */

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

    it("renders navigation items with role='link' when sidebar is open", () => {
      useSidebarStore.setState({ isOpen: true });
      renderSidebar();

      // On mobile, nav links show full text labels
      expect(screen.getByText("Dashboard")).toBeInTheDocument();
      expect(screen.getByText("Vehículos")).toBeInTheDocument();
    });

    it("hides logo and FleetStatusCard on mobile", () => {
      useSidebarStore.setState({ isOpen: true });
      renderSidebar();

      expect(screen.queryByText("MUNI FLOTA")).not.toBeInTheDocument();
      expect(
        screen.queryByText("Sistema de Mantenimiento Preventivo Municipal")
      ).not.toBeInTheDocument();
      expect(screen.queryByText("Flota en sitio")).not.toBeInTheDocument();
    });

    it("does NOT render sidebar content when isOpen is false", () => {
      useSidebarStore.setState({ isOpen: false });
      renderSidebar();

      expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    });

    it("uses role='dialog' and aria-modal='true' when open", () => {
      useSidebarStore.setState({ isOpen: true });
      renderSidebar();

      const dialog = screen.getByRole("dialog");
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveAttribute("aria-modal", "true");
    });

    it("closes sidebar on Escape key press", async () => {
      const user = userEvent.setup();
      useSidebarStore.setState({ isOpen: true });
      renderSidebar();

      expect(screen.getByRole("dialog")).toBeInTheDocument();

      await user.keyboard("{Escape}");

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("traps Tab focus within sidebar links cycling first→last→first", async () => {
      const user = userEvent.setup();
      useSidebarStore.setState({ isOpen: true });
      renderSidebar();

      const links = screen.getAllByRole("link");
      expect(links.length).toBeGreaterThanOrEqual(2);

      const firstLink = links[0];
      const lastLink = links[links.length - 1];

      // Focus the last link
      lastLink.focus();
      expect(document.activeElement).toBe(lastLink);

      // Tab from last link should cycle to first
      await user.keyboard("{Tab}");
      expect(document.activeElement).toBe(firstLink);

      // Shift+Tab from first link should cycle to last
      await user.keyboard("{Shift>}{Tab}{/Shift}");
      expect(document.activeElement).toBe(lastLink);
    });
  });
});
