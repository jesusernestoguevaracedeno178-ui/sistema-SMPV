import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuickActions } from "../quick-actions";

describe("QuickActions", () => {
  it("renders all 3 action buttons", () => {
    render(<QuickActions />);

    expect(screen.getByText("Registrar Vehículo")).toBeInTheDocument();
    expect(screen.getByText("Crear Mantenimiento")).toBeInTheDocument();
    expect(screen.getByText("Ver Reportes")).toBeInTheDocument();
  });

  it("renders links to correct routes", () => {
    render(<QuickActions />);

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(3);

    const hrefs = links.map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/vehiculos/nuevo");
    expect(hrefs).toContain("/mantenimientos/nuevo");
    expect(hrefs).toContain("/reportes");
  });

  it("renders SVG icons for each action", () => {
    const { container } = render(<QuickActions />);

    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBe(3);
  });
});
