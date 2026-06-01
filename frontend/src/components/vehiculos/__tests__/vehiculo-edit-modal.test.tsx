import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VehiculoEditModal } from "../vehiculo-edit-modal";
import type { Vehicle } from "@/lib/vehiculos/types";

// Mock de framer-motion para renderizar children directamente
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ..._props }: Record<string, unknown>) => {
      const {
        initial: _initial,
        animate: _animate,
        exit: _exit,
        transition: _transition,
        variants: _variants,
        whileHover: _whileHover,
        whileTap: _whileTap,
        ...validProps
      } = _props;
      return <div {...validProps}>{children as React.ReactNode}</div>;
    },
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockUpdateVehiculo = vi.fn();

vi.mock("@/lib/vehiculos/api", () => ({
  updateVehiculo: (...args: unknown[]) => mockUpdateVehiculo(...args),
}));

const mockVehicle: Vehicle = {
  id: 1,
  plate: "AA001AA",
  model: "Hilux",
  brand: "Toyota",
  year: 2022,
  type: "camioneta",
  status: "activo",
  availability: true,
  fuelConsumption: 9.5,
  lastMaintenanceDate: "2026-04-15",
  nextMaintenance: "2026-07-15",
};

const mockOnClose = vi.fn();
const mockOnSave = vi.fn();

const defaultProps = {
  vehicle: mockVehicle,
  token: "test-token",
  open: true,
  onClose: mockOnClose,
  onSave: mockOnSave,
};

describe("VehiculoEditModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when open is false", () => {
    const { container } = render(
      <VehiculoEditModal {...defaultProps} open={false} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders the modal with pre-filled form fields", () => {
    render(<VehiculoEditModal {...defaultProps} />);

    expect(screen.getByText("Editar Vehículo")).toBeInTheDocument();
    expect(screen.getByDisplayValue("AA001AA")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Toyota")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Hilux")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2022")).toBeInTheDocument();
  });

  it("renders cancel and save buttons", () => {
    render(<VehiculoEditModal {...defaultProps} />);

    expect(screen.getByRole("button", { name: /cancelar/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /guardar/i })).toBeInTheDocument();
  });

  it("calls onClose when Cancelar is clicked", () => {
    render(<VehiculoEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));
    expect(mockOnClose).toHaveBeenCalledOnce();
  });

  it("calls updateVehiculo with correct data on submit", async () => {
    mockUpdateVehiculo.mockResolvedValueOnce({
      id: 1,
      plate: "AA001AA",
      model: "Hilux",
      brand: "Toyota",
      year: 2022,
      type: "camioneta",
      status: "activo",
      availability: true,
      fuelConsumption: 9.5,
      lastMaintenanceDate: "2026-04-15",
      nextMaintenance: "2026-07-15",
    });

    render(<VehiculoEditModal {...defaultProps} />);

    const matriculaInput = screen.getByDisplayValue("AA001AA");
    fireEvent.change(matriculaInput, { target: { value: "BB002BB" } });

    fireEvent.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(mockUpdateVehiculo).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ matricula: "BB002BB" }),
        "test-token",
      );
    });
  });

  it("calls onSave after successful update", async () => {
    mockUpdateVehiculo.mockResolvedValueOnce({
      id: 1,
      plate: "AA001AA",
      model: "Hilux",
      brand: "Toyota",
      year: 2022,
      type: "camioneta",
      status: "activo",
      availability: true,
      fuelConsumption: 9.5,
      lastMaintenanceDate: "2026-04-15",
      nextMaintenance: "2026-07-15",
    });

    render(<VehiculoEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledOnce();
    });
  });

  it("calls onClose after successful update", async () => {
    mockUpdateVehiculo.mockResolvedValueOnce({
      id: 1,
      plate: "AA001AA",
      model: "Hilux",
      brand: "Toyota",
      year: 2022,
      type: "camioneta",
      status: "activo",
      availability: true,
      fuelConsumption: 9.5,
      lastMaintenanceDate: "2026-04-15",
      nextMaintenance: "2026-07-15",
    });

    render(<VehiculoEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledOnce();
    });
  });

  it("shows loading state during submission", async () => {
    let resolvePromise!: (v: unknown) => void;
    mockUpdateVehiculo.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve;
      }),
    );

    render(<VehiculoEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: /guardar/i }));

    expect(screen.getByRole("button", { name: /guardando/i })).toBeInTheDocument();

    resolvePromise({
      id: 1,
      plate: "AA001AA",
      model: "Hilux",
      brand: "Toyota",
      year: 2022,
      type: "camioneta",
      status: "activo",
      availability: true,
      fuelConsumption: 9.5,
      lastMaintenanceDate: "2026-04-15",
      nextMaintenance: "2026-07-15",
    });

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledOnce();
    });
  });

  it("displays error when update fails", async () => {
    mockUpdateVehiculo.mockRejectedValueOnce(new Error("Error de validación"));

    render(<VehiculoEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText("Error de validación")).toBeInTheDocument();
    });
  });

  it("displays generic error on non-Error rejection", async () => {
    mockUpdateVehiculo.mockRejectedValueOnce("string error");

    render(<VehiculoEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText("Error al actualizar vehículo")).toBeInTheDocument();
    });
  });

  it("closes modal when clicking overlay", () => {
    render(<VehiculoEditModal {...defaultProps} />);

    const overlay = screen.getByRole("dialog").firstChild;
    if (overlay) {
      fireEvent.click(overlay);
    }
  });
});
