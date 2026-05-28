import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AveriaForm } from "../AveriaForm";
import * as api from "@/lib/averias/api";

// ── Mock API ────────────────────────────────────────────────────────
const mockCreateAveria = vi.fn();
vi.mock("@/lib/averias/api", () => ({
  createAveria: (...args: unknown[]) => mockCreateAveria(...args),
}));

const mockOnSave = vi.fn();

const defaultProps = {
  token: "test-token",
  onSave: mockOnSave,
};

/**
 * Mock vehicle list response so the dropdown populates.
 */
const mockVehicleResponse = {
  results: [
    { id: 1, matricula: "ABC123", modelo: "Hilux" },
    { id: 2, matricula: "DEF456", modelo: "Ranger" },
  ],
};

describe("AveriaForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockVehicleResponse),
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // ── Render form fields ───────────────────────────────────────

  it("renders form fields: vehículo, urgencia, descripción", async () => {
    render(<AveriaForm {...defaultProps} />);

    // Vehicle dropdown should show vehicle options after fetch resolves
    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/vehículo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/nivel de urgencia/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/descripción/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /reportar avería/i }),
    ).toBeInTheDocument();
  });

  // ── Validation ───────────────────────────────────────────────

  it("shows validation error when submitting without required fields", async () => {
    render(<AveriaForm {...defaultProps} />);

    // Submit without filling any fields
    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(
        screen.getByText("Vehículo y nivel de urgencia son obligatorios."),
      ).toBeInTheDocument();
    });

    // API should NOT be called when validation fails
    expect(mockCreateAveria).not.toHaveBeenCalled();
  });

  // ── Submit calls API ─────────────────────────────────────────

  it("calls createAveria with form data on submit", async () => {
    mockCreateAveria.mockResolvedValueOnce({ id: 1 });

    render(<AveriaForm {...defaultProps} />);

    // Wait for vehicles to load
    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    // Fill in required fields
    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "alta" } });

    const descripcionInput = screen.getByLabelText(/descripción/i);
    fireEvent.change(descripcionInput, { target: { value: "Fallo en motor" } });

    // Submit the form
    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(mockCreateAveria).toHaveBeenCalledWith(
        {
          vehiculo: 1,
          nivel_urgencia: "alta",
          descripcion: "Fallo en motor",
        },
        "test-token",
      );
    });
  });

  it("does not send descripcion if empty", async () => {
    mockCreateAveria.mockResolvedValueOnce({ id: 1 });

    render(<AveriaForm {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "media" } });

    // Leave descripcion empty — should send undefined

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(mockCreateAveria).toHaveBeenCalledWith(
        {
          vehiculo: 1,
          nivel_urgencia: "media",
          descripcion: undefined,
        },
        "test-token",
      );
    });
  });

  // ── Success calls onSave ─────────────────────────────────────

  it("calls onSave after successful creation", async () => {
    mockCreateAveria.mockResolvedValueOnce({ id: 1 });

    render(<AveriaForm {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "baja" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledOnce();
    });
  });

  // ── Server error display ─────────────────────────────────────

  it("displays server error when API call fails", async () => {
    mockCreateAveria.mockRejectedValueOnce(new Error("Error del servidor"));

    render(<AveriaForm {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "alta" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByText("Error del servidor")).toBeInTheDocument();
    });

    // onSave should NOT be called on error
    expect(mockOnSave).not.toHaveBeenCalled();
  });

  it("displays generic error on non-Error rejection", async () => {
    mockCreateAveria.mockRejectedValueOnce("string error");

    render(<AveriaForm {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "critica" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(
        screen.getByText("Error al crear el reporte de avería"),
      ).toBeInTheDocument();
    });
  });

  // ── Loading state ────────────────────────────────────────────

  it("disables submit button while submitting", async () => {
    let resolvePromise!: (v: unknown) => void;
    mockCreateAveria.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve;
      }),
    );

    render(<AveriaForm {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "alta" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      const submitBtn = screen.getByRole("button", { name: /creando\.\.\./i });
      expect(submitBtn).toBeDisabled();
    });

    resolvePromise({ id: 1 });
  });
});
