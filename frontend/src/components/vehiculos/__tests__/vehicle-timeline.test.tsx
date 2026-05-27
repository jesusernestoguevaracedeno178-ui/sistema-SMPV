import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { VehicleTimeline } from "../vehicle-timeline";
import type { HistorialResponse } from "@/lib/vehiculos/types";

// ─── Mocks ─────────────────────────────────────────────────────────────

vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    tokens: { access: "test-access-token", refresh: "test-refresh-token" },
    user: { id: 1, username: "testuser", rol: "director" },
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    logout: vi.fn(),
    clearError: vi.fn(),
  }),
}));

const mockFetchHistory = vi.fn();
vi.mock("@/lib/vehiculos/api", () => ({
  fetchVehicleHistory: (...args: unknown[]) => mockFetchHistory(...args),
}));

// ─── Fixtures ──────────────────────────────────────────────────────────

function buildResponse(
  overrides: Partial<HistorialResponse> = {},
): HistorialResponse {
  return {
    count: 0,
    next: null,
    previous: null,
    results: [],
    ...overrides,
  };
}

const combustibleItem = {
  id: 1,
  tipo: "combustible" as const,
  fecha: "2026-05-26T10:00:00Z",
  resumen: "Carga de 45.5 L — 15,000 km",
  detalle: { litros_combustible: 45.5, km_lectura: 15000 },
};

const averiaItem = {
  id: 2,
  tipo: "averia" as const,
  fecha: "2026-05-25T14:30:00Z",
  resumen: "Fallo en el motor de arranque",
  detalle: {
    nivel_urgencia: "alta",
    nivel_urgencia_display: "Alta",
    estado: "pendiente",
    estado_display: "Pendiente",
    descripcion: "El motor de arranque no responde al girar la llave.",
  },
};

const alertaItem = {
  id: 3,
  tipo: "alerta" as const,
  fecha: "2026-05-24T08:00:00Z",
  resumen: "Cambio de aceite programado",
  detalle: {
    tipo_alerta: "mantenimiento",
    tipo_alerta_display: "Mantenimiento",
    estado: "pendiente",
    detalle: "Se acerca la fecha de cambio de aceite.",
    fecha_programada: "2026-06-01T00:00:00Z",
  },
};

// ─── Tests ─────────────────────────────────────────────────────────────

describe("VehicleTimeline", () => {
  beforeEach(() => {
    mockFetchHistory.mockReset();
  });

  it("renders loading skeleton on mount", () => {
    // Never resolve the promise to keep loading state
    mockFetchHistory.mockReturnValue(new Promise<HistorialResponse>(() => {}));

    render(<VehicleTimeline vehicleId={1} />);

    expect(screen.getByTestId("timeline-skeleton")).toBeInTheDocument();
  });

  it("renders empty state when API returns no items", async () => {
    mockFetchHistory.mockResolvedValue(buildResponse({ count: 0 }));

    render(<VehicleTimeline vehicleId={1} />);

    await waitFor(() => {
      expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    });

    expect(screen.getByText("Sin historial disponible")).toBeInTheDocument();
  });

  it("renders error state and retry button when API throws", async () => {
    mockFetchHistory.mockRejectedValue(new Error("Error de red"));

    render(<VehicleTimeline vehicleId={1} />);

    await waitFor(() => {
      expect(screen.getByTestId("error-banner")).toBeInTheDocument();
    });

    expect(screen.getByText("Error de red")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /reintentar/i }),
    ).toBeInTheDocument();
  });

  it("renders items with correct tipo badges", async () => {
    mockFetchHistory.mockResolvedValue(
      buildResponse({
        count: 3,
        results: [combustibleItem, averiaItem, alertaItem],
      }),
    );

    render(<VehicleTimeline vehicleId={1} />);

    await waitFor(() => {
      expect(screen.getByTestId("timeline-list")).toBeInTheDocument();
    });

    // Each tipo renders a dedicated testid
    expect(screen.getByTestId("timeline-item-combustible")).toBeInTheDocument();
    expect(screen.getByTestId("timeline-item-averia")).toBeInTheDocument();
    expect(screen.getByTestId("timeline-item-alerta")).toBeInTheDocument();

    // Badge labels
    expect(screen.getByText("Combustible")).toBeInTheDocument();
    expect(screen.getByText("Avería")).toBeInTheDocument();
    expect(screen.getByText("Alerta")).toBeInTheDocument();

    // Summary text
    expect(
      screen.getByText("Carga de 45.5 L — 15,000 km"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Fallo en el motor de arranque"),
    ).toBeInTheDocument();
  });

  it('shows "Cargar más" button when next is not null', async () => {
    mockFetchHistory.mockResolvedValue(
      buildResponse({
        count: 25,
        next: "?page=2",
        results: Array.from({ length: 20 }, (_, i) => ({
          ...combustibleItem,
          id: i + 1,
          resumen: `Item ${i + 1}`,
          detalle: { litros_combustible: 40 + i, km_lectura: 10000 + i },
        })),
      }),
    );

    render(<VehicleTimeline vehicleId={1} />);

    await waitFor(() => {
      expect(screen.getByTestId("load-more-button")).toBeInTheDocument();
    });

    expect(
      screen.getByText(/Cargar más/),
    ).toBeInTheDocument();
    // Shows remaining count
    expect(
      screen.getByText(/5 restantes/),
    ).toBeInTheDocument();
  });

  it("does not show load-more when next is null", async () => {
    mockFetchHistory.mockResolvedValue(
      buildResponse({
        count: 3,
        results: [combustibleItem, averiaItem, alertaItem],
        next: null,
      }),
    );

    render(<VehicleTimeline vehicleId={1} />);

    await waitFor(() => {
      expect(screen.getByTestId("timeline-list")).toBeInTheDocument();
    });

    expect(
      screen.queryByTestId("load-more-button"),
    ).not.toBeInTheDocument();
  });

  it("expands detail on click and collapses on second click", async () => {
    mockFetchHistory.mockResolvedValue(
      buildResponse({
        count: 1,
        results: [combustibleItem],
      }),
    );

    render(<VehicleTimeline vehicleId={1} />);

    await waitFor(() => {
      expect(screen.getByTestId("timeline-item-combustible")).toBeInTheDocument();
    });

    // Detail labels not visible initially
    expect(screen.queryByText("Litros")).not.toBeInTheDocument();
    expect(screen.queryByText("Kilometraje")).not.toBeInTheDocument();

    // Click to expand
    fireEvent.click(screen.getByTestId("timeline-item-combustible"));
    expect(screen.getByText("Litros")).toBeInTheDocument();
    expect(screen.getByText("Kilometraje")).toBeInTheDocument();

    // Click to collapse
    fireEvent.click(screen.getByTestId("timeline-item-combustible"));
    expect(screen.queryByText("Litros")).not.toBeInTheDocument();
    expect(screen.queryByText("Kilometraje")).not.toBeInTheDocument();
  });

  it("calls fetchVehicleHistory with correct vehicleId", async () => {
    mockFetchHistory.mockResolvedValue(buildResponse({ count: 0 }));

    render(<VehicleTimeline vehicleId={42} />);

    await waitFor(() => {
      expect(mockFetchHistory).toHaveBeenCalledWith(
        "test-access-token",
        42,
        undefined,
      );
    });
  });

  it("loads more items when Cargar más is clicked", async () => {
    // First call returns page 1 with next page
    mockFetchHistory.mockResolvedValueOnce(
      buildResponse({
        count: 25,
        next: "http://localhost/api/vehiculos/1/historial/?page=2",
        results: Array.from({ length: 20 }, (_, i) => ({
          ...combustibleItem,
          id: i + 1,
          resumen: `Item ${i + 1}`,
        })),
      }),
    );
    // Second call returns page 2 with no next
    mockFetchHistory.mockResolvedValueOnce(
      buildResponse({
        count: 25,
        next: null,
        results: Array.from({ length: 5 }, (_, i) => ({
          ...averiaItem,
          id: 21 + i,
          resumen: `Item ${21 + i}`,
        })),
      }),
    );

    render(<VehicleTimeline vehicleId={1} />);

    await waitFor(() => {
      expect(screen.getByTestId("load-more-button")).toBeInTheDocument();
    });

    // Click load more
    fireEvent.click(screen.getByTestId("load-more-button"));

    await waitFor(() => {
      expect(mockFetchHistory).toHaveBeenCalledTimes(2);
    });

    // Second call should be page 2
    expect(mockFetchHistory).toHaveBeenCalledWith(
      "test-access-token",
      1,
      2,
    );

    // Load more button should now be gone (next=null)
    await waitFor(() => {
      expect(
        screen.queryByTestId("load-more-button"),
      ).not.toBeInTheDocument();
    });

    // All 25 items rendered
    expect(screen.getByText("Item 21")).toBeInTheDocument();
    expect(screen.getByText("Item 25")).toBeInTheDocument();
  });
});
