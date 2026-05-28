import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuickActions } from "../quick-actions";

describe("QuickActions", () => {
  it("renders all 3 action buttons when no userRol provided (no filtering)", () => {
    render(<QuickActions />);

    expect(screen.getByText("Registrar Vehículo")).toBeInTheDocument();
    expect(screen.getByText("Crear Mantenimiento")).toBeInTheDocument();
    expect(screen.getByText("Ver Reportes")).toBeInTheDocument();
  });

  it("renders links to correct routes when no userRol provided", () => {
    render(<QuickActions />);

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(3);

    const hrefs = links.map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/flota/vehiculos");
    expect(hrefs).toContain("/flota/mantenimientos/nuevo");
    expect(hrefs).toContain("/flota/reportes");
  });

  describe("role-based filtering", () => {
    it("shows TECNICO only Crear Mantenimiento and Ver Reportes", () => {
      render(<QuickActions userRol="tecnico" />);

      expect(screen.queryByText("Registrar Vehículo")).not.toBeInTheDocument();
      expect(screen.getByText("Crear Mantenimiento")).toBeInTheDocument();
      expect(screen.getByText("Ver Reportes")).toBeInTheDocument();
    });

    it("shows ECONOMICO only Ver Reportes", () => {
      render(<QuickActions userRol="economico" />);

      expect(screen.queryByText("Registrar Vehículo")).not.toBeInTheDocument();
      expect(screen.queryByText("Crear Mantenimiento")).not.toBeInTheDocument();
      expect(screen.getByText("Ver Reportes")).toBeInTheDocument();
    });

    it("shows OPERADOR Registrar Vehículo and Ver Reportes (not Crear Mantenimiento)", () => {
      render(<QuickActions userRol="operador" />);

      expect(screen.getByText("Registrar Vehículo")).toBeInTheDocument();
      expect(screen.queryByText("Crear Mantenimiento")).not.toBeInTheDocument();
      expect(screen.getByText("Ver Reportes")).toBeInTheDocument();
    });

    it("shows DIRECTOR all 3 actions", () => {
      render(<QuickActions userRol="director" />);

      expect(screen.getByText("Registrar Vehículo")).toBeInTheDocument();
      expect(screen.getByText("Crear Mantenimiento")).toBeInTheDocument();
      expect(screen.getByText("Ver Reportes")).toBeInTheDocument();
    });
  });
});
