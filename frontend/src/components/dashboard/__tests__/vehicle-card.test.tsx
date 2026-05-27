import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { VehicleCard } from "../vehicle-card";
import { VehicleCardsGrid } from "../vehicle-cards-grid";

describe("VehicleCard", () => {
  const mockVehicle = {
    id: 1,
    plate: "ABC123",
    model: "Toyota Hilux",
    status: "activo",
    lastMaintenanceDate: "2026-04-15",
    nextMaintenance: "2026-06-15",
  };

  it("renders plate and model", () => {
    render(<VehicleCard vehicle={mockVehicle} />);

    expect(screen.getByText("ABC123")).toBeInTheDocument();
    expect(screen.getByText("Toyota Hilux")).toBeInTheDocument();
  });

  it("renders status badge", () => {
    render(<VehicleCard vehicle={mockVehicle} />);

    expect(screen.getByText("Activo")).toBeInTheDocument();
  });

  it("renders next maintenance date", () => {
    render(<VehicleCard vehicle={mockVehicle} />);

    expect(screen.getByText(/jun/i)).toBeInTheDocument();
  });

  it("renders maintenance date label", () => {
    render(<VehicleCard vehicle={mockVehicle} />);

    expect(screen.getByText("Próximo mantenimiento")).toBeInTheDocument();
  });

  it("shows 'Sin fecha' when no next maintenance date", () => {
    const vehicleNoDate = { ...mockVehicle, nextMaintenance: null };
    render(<VehicleCard vehicle={vehicleNoDate} />);

    expect(screen.getByText(/Sin fecha/i)).toBeInTheDocument();
  });
});

describe("VehicleCardsGrid", () => {
  const mockVehicles = [
    { id: 1, plate: "ABC123", model: "Toyota Hilux", status: "activo", lastMaintenanceDate: "2026-04-15", nextMaintenance: "2026-06-15" },
    { id: 2, plate: "DEF456", model: "Ford Ranger", status: "en_taller", lastMaintenanceDate: "2026-03-10", nextMaintenance: "2026-05-20" },
    { id: 3, plate: "GHI789", model: "Chevrolet S10", status: "fuera_de_servicio", lastMaintenanceDate: null, nextMaintenance: null },
  ];

  it("renders all vehicle cards", () => {
    render(<VehicleCardsGrid vehicles={mockVehicles} loading={false} />);

    expect(screen.getByText("ABC123")).toBeInTheDocument();
    expect(screen.getByText("DEF456")).toBeInTheDocument();
    expect(screen.getByText("GHI789")).toBeInTheDocument();
  });

  it("renders section title", () => {
    render(<VehicleCardsGrid vehicles={mockVehicles} loading={false} />);

    expect(screen.getByText("Vehículos")).toBeInTheDocument();
  });

  it("shows loading skeleton when loading is true", () => {
    const { container } = render(<VehicleCardsGrid vehicles={[]} loading={true} />);

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(3);
  });

  it("shows empty state when no vehicles and not loading", () => {
    render(<VehicleCardsGrid vehicles={[]} loading={false} />);

    expect(screen.getByText(/No hay vehículos registrados/i)).toBeInTheDocument();
  });

  it("renders nextMaintenance date from real backend data shape", () => {
    render(<VehicleCardsGrid vehicles={mockVehicles} loading={false} />);

    // With real backend data, nextMaintenance comes as ISO date
    expect(screen.getByText(/jun/i)).toBeInTheDocument();
    expect(screen.getByText(/may/i)).toBeInTheDocument();
  });

  it("limits to 6 vehicles", () => {
    const manyVehicles = Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      plate: `VEH${i + 1}`,
      model: "Model",
      status: "activo",
      lastMaintenanceDate: null,
    }));

    render(<VehicleCardsGrid vehicles={manyVehicles} loading={false} />);

    // Only 6 vehicles should render
    const plates = screen.getAllByText(/VEH\d/);
    expect(plates.length).toBe(6);
  });
});
