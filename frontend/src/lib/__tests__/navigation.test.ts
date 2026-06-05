import { describe, it, expect } from "vitest";
import { navItems, getNavItems } from "@/lib/navigation";

describe("navItems", () => {
  it("exports exactly 10 items", () => {
    expect(navItems).toHaveLength(10);
  });

  it("defines Dashboard with href /", () => {
    const item = navItems.find((n) => n.label === "Tablero");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/");
    expect(item!.icon).toBe("LayoutDashboard");
  });

  it("defines Vehículos with href /flota/vehiculos", () => {
    const item = navItems.find((n) => n.label === "Vehículos");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/vehiculos");
    expect(item!.icon).toBe("Truck");
  });

  it("defines Mantenimientos with href /flota/mantenimientos", () => {
    const item = navItems.find((n) => n.label === "Mantenimientos");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/mantenimientos");
    expect(item!.icon).toBe("Wrench");
  });

  it("defines Reportes de averías with href /flota/reportes-averias", () => {
    const item = navItems.find((n) => n.label === "Reportes de averías");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/reportes-averias");
    expect(item!.icon).toBe("AlertTriangle");
  });

  it("defines Alertas preventivas with href /flota/alertas", () => {
    const item = navItems.find((n) => n.label === "Alertas preventivas");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/alertas");
    expect(item!.icon).toBe("Bell");
  });

  it("defines Solicitudes de extracción with href /flota/solicitudes", () => {
    const item = navItems.find((n) => n.label === "Solicitudes de extracción");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/solicitudes");
    expect(item!.icon).toBe("FileText");
  });

  it("defines Piezas y repuestos with href /flota/piezas", () => {
    const item = navItems.find((n) => n.label === "Piezas y repuestos");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/piezas");
    expect(item!.icon).toBe("Package");
  });

  it("defines Usuarios y roles with href /flota/usuarios", () => {
    const item = navItems.find((n) => n.label === "Usuarios y roles");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/usuarios");
    expect(item!.icon).toBe("Users");
  });

  it("defines Reportes with href /flota/reportes", () => {
    const item = navItems.find((n) => n.label === "Reportes");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/reportes");
    expect(item!.icon).toBe("BarChart3");
  });

  it("defines Configuración with href /flota/configuracion", () => {
    const item = navItems.find((n) => n.label === "Configuración");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/flota/configuracion");
    expect(item!.icon).toBe("Settings");
  });
});

describe("getNavItems", () => {
  it("returns 10 items with /director/ prefix for director role", () => {
    const items = getNavItems("director");
    expect(items).toHaveLength(10);
    items.forEach((item) => {
      expect(item.href).toMatch(/^\/director/);
    });
  });

  it("maps Dashboard to /{rol} (no /flota)", () => {
    const items = getNavItems("director");
    const dashboard = items.find((n) => n.label === "Tablero");
    expect(dashboard).toBeDefined();
    expect(dashboard!.href).toBe("/director");
  });

  it("maps Vehículos to /tecnico/flota/vehiculos for tecnico role", () => {
    const items = getNavItems("tecnico");
    const vehiculos = items.find((n) => n.label === "Vehículos");
    expect(vehiculos).toBeDefined();
    expect(vehiculos!.href).toBe("/tecnico/flota/vehiculos");
  });

  it("maps all /flota/* items to /{rol}/flota/* pattern and excludes restricted items", () => {
    const items = getNavItems("operador");
    // Usuarios y roles is restricted to director only, excluded for operador
    expect(items.find((n) => n.label === "Usuarios y roles")).toBeUndefined();
    const labelsHrefs: [string, string][] = [
      ["Mantenimientos", "/operador/flota/mantenimientos"],
      ["Reportes de averías", "/operador/flota/reportes-averias"],
      ["Alertas preventivas", "/operador/flota/alertas"],
      ["Solicitudes de extracción", "/operador/flota/solicitudes"],
      ["Piezas y repuestos", "/operador/flota/piezas"],
      ["Reportes", "/operador/flota/reportes"],
      ["Configuración", "/operador/flota/configuracion"],
    ];
    for (const [label, expectedHref] of labelsHrefs) {
      const item = items.find((n) => n.label === label);
      expect(item).toBeDefined();
      expect(item!.href).toBe(expectedHref);
    }
  });

  it("returns correct hrefs for economico role and excludes restricted items", () => {
    const items = getNavItems("economico");
    expect(items.find((n) => n.label === "Usuarios y roles")).toBeUndefined();
    const dashboard = items.find((n) => n.label === "Tablero");
    expect(dashboard!.href).toBe("/economico");
    const vehiculos = items.find((n) => n.label === "Vehículos");
    expect(vehiculos!.href).toBe("/economico/flota/vehiculos");
  });
});
