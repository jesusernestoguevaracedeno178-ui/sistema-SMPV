import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Sidebar } from "../sidebar";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

const mockNavItems = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  { label: "Reportes de averías", icon: "AlertTriangle", href: "/reportes-averias" },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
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
    renderSidebarWithActive("/vehiculos");

    const allLinks = screen.getAllByRole("link");
    const vehiculosLink = allLinks.find(
      (link) => link.getAttribute("href") === "/vehiculos"
    );
    expect(vehiculosLink).toBeTruthy();
    expect(vehiculosLink!.className).toContain("active");
  });

  it("renders fleet status card skeleton when no data published yet", () => {
    renderSidebar();

    // Title is always shown
    expect(screen.getByText("Flota en sitio")).toBeInTheDocument();
    // Before publish, skeleton elements should be rendered instead of real data
    // The fleet-total text only exists when real data is shown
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

    // When collapsed, the logo text should not be visible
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

      // Unrestricted items still show
      expect(screen.getByText("Dashboard")).toBeInTheDocument();
      expect(screen.getByText("Vehículos")).toBeInTheDocument();
      // Restricted items (Usuarios y roles) are hidden until userRol loads
      expect(screen.queryByText("Usuarios y roles")).not.toBeInTheDocument();
    });
  });
});
