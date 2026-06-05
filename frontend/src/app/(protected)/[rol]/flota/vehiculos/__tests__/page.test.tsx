import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from "vitest";
import { render, screen, act, fireEvent, within } from "@testing-library/react";
import VehiculosPage from "../page";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";
import * as api from "@/lib/vehiculos/api";

// Mock VehiculoCreateModal so we don't need framer-motion + global fetch
let capturedCreateModalProps: Record<string, unknown> = {};
vi.mock("@/components/vehiculos/VehiculoCreateModal", () => ({
  VehiculoCreateModal: (props: Record<string, unknown>) => {
    capturedCreateModalProps = props;
    if (!props.open) return null;
    return (
      <div data-testid="vehiculo-create-modal">
        <button
          data-testid="create-modal-close"
          onClick={() => (props.onClose as () => void)?.()}
        >
          Cerrar modal
        </button>
      </div>
    );
  },
}));

// Mock modules
vi.mock("@/lib/auth/context", () => ({
  useAuth: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
  usePathname: vi.fn(() => "/flota/vehiculos"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));



const mockVehicleData = {
  vehicles: [
    {
      id: 1,
      plate: "AA001AA",
      model: "Hilux",
      brand: "Toyota",
      year: 2022,
      type: "camioneta" as const,
      status: "activo" as const,
      availability: true,
      fuelConsumption: 9.5,
      lastMaintenanceDate: "2026-04-15",
      nextMaintenance: "2026-07-15",
    },
  ],
  totalCount: 1,
  totalPages: 1,
};

const mockKpi = {
  vehiculosActivos: 18,
  enMantenimiento: 8,
  fueraDeServicio: 4,
  disponibilidadOperativa: 60,
  consumoPromedio: 8.5,
  proximosMantenimientos: 5,
};

let fetchVehiculosMock: Mock;
let fetchVehiculosKpiMock: Mock;
let deleteVehiculoMock: Mock;
let updateVehiculoMock: Mock;

beforeEach(() => {
  vi.useFakeTimers();

  (useAuth as Mock).mockReturnValue({
    tokens: { access: "test-token", refresh: "test-refresh" },
    user: {
      id: 1,
      username: "admin",
      email: "admin@test.com",
      full_name: "Admin User",
      first_name: "Admin",
      last_name: "User",
      rol: "director",
      rol_display: "Director",
    },
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    logout: vi.fn(),
    clearError: vi.fn(),
  });

  (useRouter as Mock).mockReturnValue({ push: vi.fn() });

  fetchVehiculosMock = vi.spyOn(api, "fetchVehiculos").mockResolvedValue(mockVehicleData);
  fetchVehiculosKpiMock = vi.spyOn(api, "fetchVehiculosKpi").mockResolvedValue(mockKpi);
  deleteVehiculoMock = vi.spyOn(api, "deleteVehiculo").mockResolvedValue(undefined);
  updateVehiculoMock = vi.spyOn(api, "updateVehiculo").mockResolvedValue(mockVehicleData.vehicles[0]);

  // Mock matchMedia for responsive components
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("VehiculosPage — debounce & loading split", () => {
  function renderPage() {
    return render(
      <FleetStatusProvider>
        <VehiculosPage />
      </FleetStatusProvider>,
    );
  }

  it("shows skeleton on initial load (initialLoading=true)", async () => {
    // Don't resolve the API call yet
    fetchVehiculosMock.mockImplementation(
      () =>
        new Promise(() => {
          /* never resolves */
        }),
    );
    fetchVehiculosKpiMock.mockImplementation(
      () =>
        new Promise(() => {
          /* never resolves */
        }),
    );

    renderPage();

    // Should show skeleton elements while initialLoading is true
    const skeletons = document.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows vehicle data once API resolves (initialLoading=false)", async () => {
    renderPage();

    // Wait for the API to resolve
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Vehicle plates should be visible
    expect(screen.getByText("AA001AA")).toBeInTheDocument();

    // KPI data should be visible
    expect(screen.getByText("18")).toBeInTheDocument();
  });

  it("shows searching indicator in header when refetching on search", { timeout: 10000 }, async () => {
    renderPage();

    // Wait for initial load to complete
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Verify initial load happened: vehicle data rendered
    expect(screen.getByText("AA001AA")).toBeInTheDocument();

    // Now: next API call should block (searching=true)
    fetchVehiculosMock.mockImplementation(
      () =>
        new Promise(() => {
          /* blocks — keeps searching=true */
        }),
    );

    // Type in search — triggers onSearchChange
    const searchInput = screen.getByPlaceholderText(/buscar por placa o modelo/i);
    fireEvent.change(searchInput, { target: { value: "AA" } });

    // Advance past the debounce delay (300ms)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });

    // The page should show a searching indicator when refetching on search
    const indicator = screen.queryByTestId("searching-indicator");
    expect(indicator).toBeInTheDocument();
  });
});

describe("VehiculosPage — edit modal", () => {
  function renderPage() {
    return render(
      <FleetStatusProvider>
        <VehiculosPage />
      </FleetStatusProvider>,
    );
  }

  it("opens VehiculoEditModal when clicking edit button", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Click the edit button — opens modal synchronously
    fireEvent.click(screen.getByRole("button", { name: /editar aa001aa/i }));

    // Flush pending renders
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Modal should appear synchronously
    expect(screen.getByText("Editar Vehículo")).toBeInTheDocument();
    expect(screen.getByDisplayValue("AA001AA")).toBeInTheDocument();
  });

  it("closes edit modal when cancel is clicked", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Open the edit modal
    fireEvent.click(screen.getByRole("button", { name: /editar aa001aa/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText("Editar Vehículo")).toBeInTheDocument();

    // Click cancel
    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));

    // Modal should close
    expect(screen.queryByText("Editar Vehículo")).not.toBeInTheDocument();
  });

  it("refreshes the list after edit modal saves", async () => {
    updateVehiculoMock.mockResolvedValue(mockVehicleData.vehicles[0]);
    fetchVehiculosMock.mockClear();
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Open edit modal
    fireEvent.click(screen.getByRole("button", { name: /editar aa001aa/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText("Editar Vehículo")).toBeInTheDocument();

    // Submit the form
    fireEvent.click(screen.getByRole("button", { name: /guardar/i }));

    // Wait for updateVehiculo to resolve
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Should have called updateVehiculo
    expect(updateVehiculoMock).toHaveBeenCalled();

    // After save, the modal closes
    expect(screen.queryByText("Editar Vehículo")).not.toBeInTheDocument();

    // fetchVehiculos should be called again (initial load + refresh)
    expect(fetchVehiculosMock).toHaveBeenCalledTimes(2);
  });
});

describe("VehiculosPage — create modal", () => {
  function renderPage() {
    return render(
      <FleetStatusProvider>
        <VehiculosPage />
      </FleetStatusProvider>,
    );
  }

  beforeEach(() => {
    capturedCreateModalProps = {};
  });

  it("opens VehiculoCreateModal when clicking 'Registrar Vehículo' button", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Click the Registrar Vehículo button in the header
    fireEvent.click(screen.getByRole("button", { name: /registrar vehículo/i }));

    // Modal should appear
    expect(screen.getByTestId("vehiculo-create-modal")).toBeInTheDocument();
  });

  it("closes create modal when close is triggered", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Open the create modal
    fireEvent.click(screen.getByRole("button", { name: /registrar vehículo/i }));
    expect(screen.getByTestId("vehiculo-create-modal")).toBeInTheDocument();

    // Close the modal
    fireEvent.click(screen.getByTestId("create-modal-close"));

    // Modal should close
    expect(screen.queryByTestId("vehiculo-create-modal")).not.toBeInTheDocument();
  });

  it("refreshes the list after create modal saves", async () => {
    fetchVehiculosMock.mockClear();
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Open the create modal
    fireEvent.click(screen.getByRole("button", { name: /registrar vehículo/i }));
    expect(screen.getByTestId("vehiculo-create-modal")).toBeInTheDocument();

    // Call onSave to simulate successful save
    await act(async () => {
      const onSave = capturedCreateModalProps.onSave as () => void;
      onSave();
      await vi.advanceTimersByTimeAsync(0);
    });

    // The modal should close and list should refresh
    expect(screen.queryByTestId("vehiculo-create-modal")).not.toBeInTheDocument();

    // fetchVehiculos should have been called again (initial load + refresh)
    expect(fetchVehiculosMock).toHaveBeenCalledTimes(2);
  });

  it("passes open=false to VehiculoCreateModal when not creating", () => {
    renderPage();

    // Initially, the modal should not be open
    // We check that the mocked component didn't render (props.open is false)
    expect(screen.queryByTestId("vehiculo-create-modal")).not.toBeInTheDocument();
  });
});

describe("VehiculosPage — advanced filters", () => {
  function renderPage() {
    return render(
      <FleetStatusProvider>
        <VehiculosPage />
      </FleetStatusProvider>,
    );
  }

  it("shows advanced filter panel when clicking Filtros button", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Initially advanced filters section should not be visible
    expect(screen.queryByText("Filtros Avanzados")).not.toBeInTheDocument();

    // Click the Filtros button
    fireEvent.click(screen.getByRole("button", { name: /filtros/i }));

    // Advanced filter panel should appear
    expect(screen.getByText("Filtros Avanzados")).toBeInTheDocument();
    expect(screen.getAllByLabelText("Tipo")[0]).toBeInTheDocument();
    expect(screen.getByLabelText("Año desde")).toBeInTheDocument();
    expect(screen.getByLabelText("Año hasta")).toBeInTheDocument();
  });

  it("re-fetches with advanced filter params when filter changes", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Show advanced filters
    fireEvent.click(screen.getByRole("button", { name: /filtros/i }));

    // Clear initial fetch calls
    fetchVehiculosMock.mockClear();

    // Change the tipo filter to SUV
    fireEvent.change(screen.getAllByLabelText("Tipo")[0], { target: { value: "suv" } });

    // Let effects propagate
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });

    // Should have been called with tipo=suv
    expect(fetchVehiculosMock).toHaveBeenCalled();
    const lastCall = fetchVehiculosMock.mock.lastCall?.[0];
    expect(lastCall?.tipo).toBe("suv");
    expect(lastCall?.page).toBe(1);
  });
});

describe("VehiculosPage — delete flow", () => {
  function renderPage() {
    return render(
      <FleetStatusProvider>
        <VehiculosPage />
      </FleetStatusProvider>,
    );
  }

  it("opens ConfirmDialog when clicking delete button", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Click delete button
    fireEvent.click(screen.getByRole("button", { name: /eliminar aa001aa/i }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // ConfirmDialog should appear
    expect(screen.getByText(/¿Estás seguro/i)).toBeInTheDocument();
  });

  it("calls deleteVehiculo on confirm and closes dialog", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Verify vehicle is rendered
    expect(screen.getByText("AA001AA")).toBeInTheDocument();

    // Click delete
    fireEvent.click(screen.getByRole("button", { name: /eliminar aa001aa/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText(/¿Estás seguro/i)).toBeInTheDocument();

    // Confirm deletion
    fireEvent.click(screen.getByRole("button", { name: /^eliminar$/i }));

    // Resolve the deleteVehiculo promise
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // deleteVehiculo should be called with the correct id
    expect(deleteVehiculoMock).toHaveBeenCalledWith(1, "test-token");

    // Dialog is now closed
    expect(screen.queryByText(/¿Estás seguro/i)).not.toBeInTheDocument();
  });

  it("does not call deleteVehiculo when cancel is clicked", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Click delete
    fireEvent.click(screen.getByRole("button", { name: /eliminar aa001aa/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText(/¿Estás seguro/i)).toBeInTheDocument();

    // Click cancel
    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));

    // Dialog should close
    expect(screen.queryByText(/¿Estás seguro/i)).not.toBeInTheDocument();

    // deleteVehiculo should NOT have been called
    expect(deleteVehiculoMock).not.toHaveBeenCalled();
  });

  it("shows error banner when delete fails", async () => {
    deleteVehiculoMock.mockRejectedValueOnce(new Error("Error de red"));

    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Click delete
    fireEvent.click(screen.getByRole("button", { name: /eliminar aa001aa/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText(/¿Estás seguro/i)).toBeInTheDocument();

    // Confirm deletion
    fireEvent.click(screen.getByRole("button", { name: /^eliminar$/i }));

    // Let the rejection propagate
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Should show error via the modal error area (ConfirmDialog shows deleteError message)
    expect(screen.getByText("Error de red")).toBeInTheDocument();
  });
});
