import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { RegistroDiarioForm } from "../daily-record-form";

describe("RegistroDiarioForm", () => {
  const mockOnSave = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    mockOnSave.mockReset();
  });

  it("renders form title and all input fields", () => {
    render(<RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />);

    expect(
      screen.getByText("Registrar Lectura Diaria"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Fecha"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Kilometraje/),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Litros de Combustible/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Guardar Registro/i }),
    ).toBeInTheDocument();
  });

  it("shows km validation error when empty on submit", async () => {
    render(<RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />);

    const kmInput = screen.getByLabelText(/Kilometraje/);
    fireEvent.change(kmInput, { target: { value: "" } });

    const litrosInput = screen.getByLabelText(/Litros de Combustible/);
    fireEvent.change(litrosInput, { target: { value: "" } });

    fireEvent.click(screen.getByRole("button", { name: /Guardar Registro/i }));

    await waitFor(() => {
      expect(
        screen.getByText("El kilometraje es obligatorio"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Los litros son obligatorios"),
      ).toBeInTheDocument();
    });

    expect(mockOnSave).not.toHaveBeenCalled();
  });

  it("shows validation error for negative km_lectura", async () => {
    render(<RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />);

    const kmInput = screen.getByLabelText(/Kilometraje/);
    fireEvent.change(kmInput, { target: { value: "-100" } });

    const litrosInput = screen.getByLabelText(/Litros de Combustible/);
    fireEvent.change(litrosInput, { target: { value: "20" } });

    fireEvent.click(screen.getByRole("button", { name: /Guardar Registro/i }));

    await waitFor(() => {
      expect(
        screen.getByText("El kilometraje debe ser un número positivo"),
      ).toBeInTheDocument();
    });

    expect(mockOnSave).not.toHaveBeenCalled();
  });

  it("shows validation error for zero litros_combustible", async () => {
    render(<RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />);

    const kmInput = screen.getByLabelText(/Kilometraje/);
    fireEvent.change(kmInput, { target: { value: "15000" } });

    const litrosInput = screen.getByLabelText(/Litros de Combustible/);
    fireEvent.change(litrosInput, { target: { value: "0" } });

    fireEvent.click(screen.getByRole("button", { name: /Guardar Registro/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Los litros deben ser un número positivo"),
      ).toBeInTheDocument();
    });

    expect(mockOnSave).not.toHaveBeenCalled();
  });

  it("shows validation error for negative litros", async () => {
    render(<RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />);

    const kmInput = screen.getByLabelText(/Kilometraje/);
    fireEvent.change(kmInput, { target: { value: "15000" } });

    const litrosInput = screen.getByLabelText(/Litros de Combustible/);
    fireEvent.change(litrosInput, { target: { value: "-10" } });

    fireEvent.click(screen.getByRole("button", { name: /Guardar Registro/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Los litros deben ser un número positivo"),
      ).toBeInTheDocument();
    });

    expect(mockOnSave).not.toHaveBeenCalled();
  });

  it("calls onSave with form data when validation passes", async () => {
    render(<RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />);

    const kmInput = screen.getByLabelText(/Kilometraje/);
    fireEvent.change(kmInput, { target: { value: "15000" } });

    const litrosInput = screen.getByLabelText(/Litros de Combustible/);
    fireEvent.change(litrosInput, { target: { value: "45.5" } });

    fireEvent.click(screen.getByRole("button", { name: /Guardar Registro/i }));

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith({
        fecha: expect.any(String),
        km_lectura: 15000,
        litros_combustible: 45.5,
      });
    });
  });

  it("shows server error message when onSave throws", async () => {
    mockOnSave.mockRejectedValue(
      new Error("Ya existe un registro para esta fecha"),
    );

    render(<RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />);

    const kmInput = screen.getByLabelText(/Kilometraje/);
    fireEvent.change(kmInput, { target: { value: "15000" } });
    const litrosInput = screen.getByLabelText(/Litros de Combustible/);
    fireEvent.change(litrosInput, { target: { value: "45.5" } });

    fireEvent.click(screen.getByRole("button", { name: /Guardar Registro/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Ya existe un registro para esta fecha"),
      ).toBeInTheDocument();
    });
  });

  it("renders with data-testid", () => {
    const { container } = render(
      <RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />,
    );
    expect(
      container.querySelector("[data-testid='registro-diario-form']"),
    ).toBeInTheDocument();
  });

  it("does not call onSave when km is zero", async () => {
    render(<RegistroDiarioForm onSave={mockOnSave} vehicleId={1} />);

    const kmInput = screen.getByLabelText(/Kilometraje/);
    fireEvent.change(kmInput, { target: { value: "0" } });
    const litrosInput = screen.getByLabelText(/Litros de Combustible/);
    fireEvent.change(litrosInput, { target: { value: "50" } });

    fireEvent.click(screen.getByRole("button", { name: /Guardar Registro/i }));

    await waitFor(() => {
      expect(
        screen.getByText("El kilometraje debe ser un número positivo"),
      ).toBeInTheDocument();
    });

    expect(mockOnSave).not.toHaveBeenCalled();
  });
});
