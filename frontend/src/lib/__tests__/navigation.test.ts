import { describe, it, expect } from "vitest";
import { navItems } from "@/lib/navigation";

describe("navItems", () => {
  it("exports exactly 10 items", () => {
    expect(navItems).toHaveLength(10);
  });

  it("defines Dashboard with href /", () => {
    const item = navItems.find((n) => n.label === "Dashboard");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/");
    expect(item!.icon).toBe("LayoutDashboard");
  });

  it("defines Vehículos with href /vehiculos", () => {
    const item = navItems.find((n) => n.label === "Vehículos");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/vehiculos");
    expect(item!.icon).toBe("Truck");
  });

  it("defines Mantenimientos with href /mantenimientos", () => {
    const item = navItems.find((n) => n.label === "Mantenimientos");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/mantenimientos");
    expect(item!.icon).toBe("Wrench");
  });

  it("defines Reportes de averías with href /reportes-averias", () => {
    const item = navItems.find((n) => n.label === "Reportes de averías");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/reportes-averias");
    expect(item!.icon).toBe("AlertTriangle");
  });

  it("defines Alertas preventivas with href /alertas", () => {
    const item = navItems.find((n) => n.label === "Alertas preventivas");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/alertas");
    expect(item!.icon).toBe("Bell");
  });

  it("defines Solicitudes de extracción with href /solicitudes", () => {
    const item = navItems.find((n) => n.label === "Solicitudes de extracción");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/solicitudes");
    expect(item!.icon).toBe("FileText");
  });

  it("defines Piezas y repuestos with href /piezas", () => {
    const item = navItems.find((n) => n.label === "Piezas y repuestos");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/piezas");
    expect(item!.icon).toBe("Package");
  });

  it("defines Usuarios y roles with href /usuarios", () => {
    const item = navItems.find((n) => n.label === "Usuarios y roles");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/usuarios");
    expect(item!.icon).toBe("Users");
  });

  it("defines Reportes with href /reportes", () => {
    const item = navItems.find((n) => n.label === "Reportes");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/reportes");
    expect(item!.icon).toBe("BarChart3");
  });

  it("defines Configuración with href /configuracion", () => {
    const item = navItems.find((n) => n.label === "Configuración");
    expect(item).toBeDefined();
    expect(item!.href).toBe("/configuracion");
    expect(item!.icon).toBe("Settings");
  });
});
