import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VehiculoDetailModal } from "../vehiculo-detail-modal";
import type { Vehicle } from "@/lib/vehiculos/types";

// ── Mock API modules ─────────────────────────────────────────────────────

const mockCreateConsumoDiario = vi.fn();
const mockFetchDailyRecords = vi.fn();
const mockFetchConsumoMensual = vi.fn();
const mockFetchLimites = vi.fn();
const mockUpdateLimites = vi.fn();

vi.mock("@/lib/vehiculos/api", () => ({
  createConsumoDiario: (...args: unknown[]) => mockCreateConsumoDiario(...args),
  fetchDailyRecords: (...args: unknown[]) => mockFetchDailyRecords(...args),
  fetchConsumoMensual: (...args: unknown[]) => mockFetchConsumoMensual(...args),
  fetchLimites: (...args: unknown[]) => mockFetchLimites(...args),
  updateLimites: (...args: unknown[]) => mockUpdateLimites(...args),
}));

// ── Test data ────────────────────────────────────────────────────────────

const TEST_VEHICLE: Vehicle = {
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

const TEST_TOKEN = "test-access-token";

const mockDailyRecordsResponse = {
  count: 2,
  next: null,
  previous: null,
  results: [
    {
      id: 2,
      vehicle_id: 1,
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
      created_by: 1,
      created_by_name: "operador1",
      created_at: "2026-05-24T10:00:00Z",
    },
    {
      id: 1,
      vehicle_id: 1,
      fecha: "2026-05-23",
      km_lectura: 14500,
      litros_combustible: 40.0,
      created_by: 1,
      created_by_name: "operador1",
      created_at: "2026-05-23T10:00:00Z",
    },
  ],
};

const mockConsumoMensual = {
  year_month: "2026-05",
  combustible_total: 200.5,
  km_total: 3500,
  limite_combustible: 500.0,
  limite_km: 5000.0,
  excede_limite: false,
  alertas: [],
};

const mockConsumoExcedido = {
  year_month: "2026-05",
  combustible_total: 550.0,
  km_total: 5200,
  limite_combustible: 500.0,
  limite_km: 5000.0,
  excede_limite: true,
  alertas: [
    {
      id: 1,
      vehiculo: 1,
      tipo_alerta: "ALERTA_CONSUMO",
      mensaje: "Límite de combustible excedido",
      leida: false,
      created_at: "2026-05-24T10:00:00Z",
    },
  ],
};

const mockLimites = {
  max_combustible_mensual: 500.0,
  max_kilometraje_mensual: 5000.0,
};

// ── Setup ────────────────────────────────────────────────────────────────

function setupMocks() {
  mockFetchDailyRecords.mockResolvedValue(mockDailyRecordsResponse);
  mockFetchConsumoMensual.mockResolvedValue(mockConsumoMensual);
  mockFetchLimites.mockResolvedValue(mockLimites);
}

beforeEach(() => {
  setupMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ── Tests ────────────────────────────────────────────────────────────────

describe("VehiculoDetailModal", () => {
  it("renders nothing when open is false", () => {
    const { container } = render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={false}
        onClose={() => {}}
      />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders vehicle info and form when open", async () => {
    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={() => {}}
      />,
    );

    // Vehicle header
    await waitFor(() => {
      expect(screen.getByText("Toyota Hilux")).toBeInTheDocument();
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
    });

    // Form section (spec R1)
    await waitFor(() => {
      expect(
        screen.getByText("Registrar Lectura Diaria"),
      ).toBeInTheDocument();
    });
  });

  it("calls fetchDailyRecords, fetchConsumoMensual, fetchLimites on open", async () => {
    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={() => {}}
      />,
    );

    await waitFor(() => {
      expect(mockFetchDailyRecords).toHaveBeenCalledWith(
        TEST_TOKEN,
        TEST_VEHICLE.id,
        expect.objectContaining({ page: 1, page_size: 30 }),
      );
      const currentMonth = new Date().getMonth() + 1;
      expect(mockFetchConsumoMensual).toHaveBeenCalledWith(
        TEST_TOKEN,
        TEST_VEHICLE.id,
        2026,
        currentMonth,
      );
      expect(mockFetchLimites).toHaveBeenCalledWith(
        TEST_TOKEN,
        TEST_VEHICLE.id,
      );
    });
  });

  it("shows monthly summary with progress bars (spec R3)", async () => {
    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={() => {}}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Resumen Mensual")).toBeInTheDocument();
    });

    // Progress indicators — "200.5 / 500.0" for fuel (using toFixed(1))
    expect(screen.getByText(/200\.5 \/ 500\.0/)).toBeInTheDocument();
    // "3500.0 / 5000.0" for km (using toFixed(1))
    expect(screen.getByText(/3500\.0 \/ 5000\.0/)).toBeInTheDocument();
  });

  it("shows alert badge when consumo exceeds limit (spec R4)", async () => {
    mockFetchDailyRecords.mockResolvedValue(mockDailyRecordsResponse);
    mockFetchConsumoMensual.mockResolvedValue(mockConsumoExcedido);
    mockFetchLimites.mockResolvedValue(mockLimites);

    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={() => {}}
      />,
    );

    await waitFor(() => {
      const badge = screen.getByTestId("consumo-alert-badge");
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveAttribute("data-exceeded", "true");
      expect(screen.getByText("Consumo excedido")).toBeInTheDocument();
    });
  });

  it("shows green badge when within limit", async () => {
    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={() => {}}
      />,
    );

    await waitFor(() => {
      const badge = screen.getByTestId("consumo-alert-badge");
      expect(badge).toHaveAttribute("data-exceeded", "false");
      expect(screen.getByText("Dentro del límite")).toBeInTheDocument();
    });
  });

  it("renders entries list section with loaded data", async () => {
    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={() => {}}
      />,
    );

    // Confirm the API was called (proves mock received the call)
    await waitFor(() => {
      expect(mockFetchDailyRecords).toHaveBeenCalled();
    });

    // Wait for the data-table (proves entries rendered after mock resolved)
    await waitFor(() => {
      expect(screen.getByTestId("daily-records-table")).toBeInTheDocument();
    });
  });

  it("inline submit creates entry and refreshes data (spec R2)", async () => {
    mockCreateConsumoDiario.mockResolvedValue({
      id: 3,
      vehiculo: 1,
      fecha: "2026-05-24",
      km_lectura: 15500,
      litros_combustible: 30.0,
      created_by: 1,
      created_by_name: "operador1",
      created_at: "2026-05-24T11:00:00Z",
    });

    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={() => {}}
      />,
    );

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText("Registrar Lectura Diaria")).toBeInTheDocument();
    });

    // Reset counts after initial loads
    mockFetchDailyRecords.mockClear();
    mockFetchConsumoMensual.mockClear();

    // Fill and submit the form
    const kmInput = screen.getByLabelText(/Kilometraje/);
    fireEvent.change(kmInput, { target: { value: "15500" } });

    const litrosInput = screen.getByLabelText(/Litros de Combustible/);
    fireEvent.change(litrosInput, { target: { value: "30" } });

    fireEvent.click(screen.getByRole("button", { name: /Guardar Registro/i }));

    await waitFor(() => {
      expect(mockCreateConsumoDiario).toHaveBeenCalledWith(
        TEST_TOKEN,
        TEST_VEHICLE.id,
        {
          fecha: expect.any(String),
          km_lectura: 15500,
          litros_combustible: 30,
        },
      );
    });

    // After submit, data should refetch (no page reload)
    await waitFor(() => {
      expect(mockFetchDailyRecords).toHaveBeenCalledTimes(1);
      expect(mockFetchConsumoMensual).toHaveBeenCalledTimes(1);
    });
  });

  it("calls onClose when backdrop is clicked", async () => {
    const onClose = vi.fn();

    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={onClose}
      />,
    );

    // Wait for render
    await waitFor(() => {
      expect(screen.getByText("Toyota Hilux")).toBeInTheDocument();
    });

    // Click the backdrop (the outer div with role="dialog")
    const dialog = screen.getByRole("dialog");
    fireEvent.click(dialog);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not close when clicking inside the panel", async () => {
    const onClose = vi.fn();

    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={true}
        onClose={onClose}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Toyota Hilux")).toBeInTheDocument();
    });

    // Click on the modal content area (inner div that stops propagation)
    const header = screen.getByText("Toyota Hilux");
    fireEvent.click(header);

    expect(onClose).not.toHaveBeenCalled();
  });

  it("does not refetch when open is false", () => {
    setupMocks();
    mockFetchDailyRecords.mockClear();
    mockFetchConsumoMensual.mockClear();
    mockFetchLimites.mockClear();

    render(
      <VehiculoDetailModal
        vehicle={TEST_VEHICLE}
        token={TEST_TOKEN}
        open={false}
        onClose={() => {}}
      />,
    );

    expect(mockFetchDailyRecords).not.toHaveBeenCalled();
    expect(mockFetchConsumoMensual).not.toHaveBeenCalled();
    expect(mockFetchLimites).not.toHaveBeenCalled();
  });
});
