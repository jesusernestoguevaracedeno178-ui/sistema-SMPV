import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VehicleLimitsTab } from "../vehicle-limits-tab";

// ─── Mocks ──────────────────────────────────────────────────────────────────

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const mockUser: { rol: string } = { rol: "operador" };
const mockTokens = { access: "test-token", refresh: "test-refresh" };

vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    tokens: mockTokens,
    user: mockUser,
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    logout: vi.fn(),
    clearError: vi.fn(),
  }),
}));

// Mock vehiculos API
const mockFetchVehiculos = vi.fn();
const mockFetchLimites = vi.fn();
const mockUpdateLimites = vi.fn();
vi.mock("@/lib/vehiculos/api", () => ({
  fetchVehiculos: (...args: unknown[]) => mockFetchVehiculos(...args),
  fetchLimites: (...args: unknown[]) => mockFetchLimites(...args),
  updateLimites: (...args: unknown[]) => mockUpdateLimites(...args),
}));

// ─── Fixtures ───────────────────────────────────────────────────────────────

const mockVehicles = [
  { id: 1, plate: "ABC-123", model: "Fiat Cronos" },
  { id: 2, plate: "DEF-456", model: "Ford Ranger" },
];

const mockLimites = {
  max_combustible_mensual: 300,
  max_kilometraje_mensual: 4000,
};

// ─── Setup / Teardown ───────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks();
  mockUser.rol = "operador";
  mockFetchVehiculos.mockResolvedValue({
    vehicles: mockVehicles,
    totalCount: 2,
    totalPages: 1,
  });
  mockFetchLimites.mockResolvedValue(mockLimites);
  mockUpdateLimites.mockResolvedValue(mockLimites);
});

// No afterEach needed — beforeEach clears mocks and each test renders fresh

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("VehicleLimitsTab", () => {
  // ── Loading state ─────────────────────────────────────────────────────

  it("shows skeleton loading state while vehicles are being fetched", () => {
    // Never resolve — keep loading
    mockFetchVehiculos.mockReturnValue(new Promise(() => {}));

    render(<VehicleLimitsTab />);

    // Skeleton elements should be visible
    const skeletons = document.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(2);
  });

  // ── Vehicle list loads & populates dropdown ───────────────────────────

  it("renders vehicle dropdown with plates and models after loading", async () => {
    render(<VehicleLimitsTab />);

    // Wait for first vehicle to be auto-selected (loaded from API)
    expect(await screen.findByText("ABC-123 — Fiat Cronos")).toBeInTheDocument();
  });

  it("renders all vehicles as options in the selector", async () => {
    render(<VehicleLimitsTab />);

    await screen.findByText("ABC-123 — Fiat Cronos");

    // Open the select to see options
    const select = screen.getByRole("combobox", { name: /vehículo/i });
    const options = select.querySelectorAll("option");

    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent("ABC-123 — Fiat Cronos");
    expect(options[1]).toHaveTextContent("DEF-456 — Ford Ranger");
  });

  it("auto-selects first vehicle and fetches its limits on mount", async () => {
    render(<VehicleLimitsTab />);

    await waitFor(() => {
      expect(mockFetchLimites).toHaveBeenCalledWith("test-token", 1);
    });
  });

  // ── Empty fleet ───────────────────────────────────────────────────────

  it("shows empty-state message when no vehicles exist", async () => {
    mockFetchVehiculos.mockResolvedValue({
      vehicles: [],
      totalCount: 0,
      totalPages: 0,
    });

    render(<VehicleLimitsTab />);

    expect(
      await screen.findByText(/no hay vehículos registrados/i),
    ).toBeInTheDocument();
  });

  it("does not render the form when fleet is empty", async () => {
    mockFetchVehiculos.mockResolvedValue({
      vehicles: [],
      totalCount: 0,
      totalPages: 0,
    });

    render(<VehicleLimitsTab />);

    await screen.findByText(/no hay vehículos registrados/i);

    expect(
      screen.queryByRole("combobox", { name: /vehículo/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /guardar/i }),
    ).not.toBeInTheDocument();
  });

  // ── 404 → defaults ────────────────────────────────────────────────────

  it("shows default limits (500L / 5000km) when API returns 404 (null)", async () => {
    mockFetchLimites.mockResolvedValue(null);

    render(<VehicleLimitsTab />);

    await screen.findByText("ABC-123 — Fiat Cronos");

    const combustibleInput = await screen.findByLabelText(/combustible/i);
    const kmInput = screen.getByLabelText(/kilometraje/i);

    expect(combustibleInput).toHaveValue(500);
    expect(kmInput).toHaveValue(5000);
  });

  // ── API failure on GET (non-404) ─────────────────────────────────────

  it("shows error message and retry button when fetchLimites fails with non-404 error", async () => {
    mockFetchLimites.mockRejectedValue(
      new Error("Error del servidor"),
    );

    render(<VehicleLimitsTab />);

    expect(
      await screen.findByText("Error del servidor"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /reintentar/i }),
    ).toBeInTheDocument();
  });

  it("retries fetchLimites when retry button is clicked after an error", async () => {
    mockFetchLimites.mockRejectedValueOnce(
      new Error("Error del servidor"),
    );
    mockFetchLimites.mockResolvedValueOnce(mockLimites);

    render(<VehicleLimitsTab />);

    await screen.findByText("Error del servidor");

    await userEvent.click(
      screen.getByRole("button", { name: /reintentar/i }),
    );

    const combustibleInput = await screen.findByLabelText(/combustible/i);
    await waitFor(() => {
      expect(combustibleInput).toHaveValue(300);
    });
    expect(mockFetchLimites).toHaveBeenCalledTimes(2);
  });

  // ── Happy path: limits loaded ─────────────────────────────────────────

  it("displays fetched limits in the form fields", async () => {
    render(<VehicleLimitsTab />);

    // Wait for limits to load — find the input element first
    const combustibleInput = await screen.findByLabelText(/combustible/i);
    const kmInput = screen.getByLabelText(/kilometraje/i);

    // Use waitFor to handle async state update timing
    await waitFor(() => {
      expect(combustibleInput).toHaveValue(300);
    });
    await waitFor(() => {
      expect(kmInput).toHaveValue(4000);
    });
  });

  it("displays section labels for the limits card", async () => {
    render(<VehicleLimitsTab />);

    expect(await screen.findByText(/límites mensuales/i)).toBeInTheDocument();
    expect(screen.getByText(/combustible/i)).toBeInTheDocument();
    expect(screen.getByText(/kilometraje/i)).toBeInTheDocument();
  });

  // ── Save: happy path ──────────────────────────────────────────────────

  it("calls updateLimites with modified values and shows success message", async () => {
    mockUpdateLimites.mockResolvedValue({
      max_combustible_mensual: 400,
      max_kilometraje_mensual: 5000,
    });

    render(<VehicleLimitsTab />);

    const combustibleInput = await screen.findByLabelText(/combustible/i);
    const kmInput = screen.getByLabelText(/kilometraje/i);

    await userEvent.clear(combustibleInput);
    await userEvent.type(combustibleInput, "400");
    await userEvent.clear(kmInput);
    await userEvent.type(kmInput, "5000");

    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(mockUpdateLimites).toHaveBeenCalledWith("test-token", 1, {
        max_combustible_mensual: 400,
        max_kilometraje_mensual: 5000,
      });
    });

    expect(
      await screen.findByText(/límites guardados exitosamente/i),
    ).toBeInTheDocument();
  });

  // ── Client-side validation ────────────────────────────────────────────

  it("rejects negative fuel value with inline error and does not call API", async () => {
    render(<VehicleLimitsTab />);

    const combustibleInput = await screen.findByLabelText(/combustible/i);

    // Use fireEvent.change for negative values — jsdom number inputs strip "-"
    fireEvent.change(combustibleInput, { target: { value: "-5" } });

    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));

    expect(
      screen.getByText(/el valor debe ser mayor o igual a 0/i),
    ).toBeInTheDocument();
    expect(mockUpdateLimites).not.toHaveBeenCalled();
  });

  it("rejects negative km value with inline error and does not call API", async () => {
    render(<VehicleLimitsTab />);

    await screen.findByLabelText(/combustible/i);
    const kmInput = screen.getByLabelText(/kilometraje/i);

    fireEvent.change(kmInput, { target: { value: "-100" } });

    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));

    expect(
      screen.getByText(/el valor debe ser mayor o igual a 0/i),
    ).toBeInTheDocument();
    expect(mockUpdateLimites).not.toHaveBeenCalled();
  });

  it("cleared fuel field becomes 0 which is valid and saves successfully", async () => {
    render(<VehicleLimitsTab />);

    const combustibleInput = await screen.findByLabelText(/combustible/i);

    // Clearing a number input results in Number("") = 0, which is valid
    fireEvent.change(combustibleInput, { target: { value: "" } });

    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));

    // Empty → Number("") = 0, which is ≥ 0, so validation passes
    await waitFor(() => {
      expect(mockUpdateLimites).toHaveBeenCalledWith("test-token", 1, {
        max_combustible_mensual: 0,
        max_kilometraje_mensual: 4000,
      });
    });
  });

  // ── Save API error ────────────────────────────────────────────────────

  it("displays error message when updateLimites fails and retains values", async () => {
    mockUpdateLimites.mockRejectedValue(
      new Error("Error del servidor al actualizar límites"),
    );

    render(<VehicleLimitsTab />);

    const combustibleInput = await screen.findByLabelText(/combustible/i);

    await userEvent.clear(combustibleInput);
    await userEvent.type(combustibleInput, "250");

    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));

    expect(
      await screen.findByText(/error del servidor al actualizar límites/i),
    ).toBeInTheDocument();

    // Input should retain the unsaved value
    expect(combustibleInput).toHaveValue(250);
  });

  // ── Role gate: non-operador ──────────────────────────────────────────

  it("shows disabled inputs and no Guardar button for non-operador role", async () => {
  mockUser.rol = "director";

    render(<VehicleLimitsTab />);

    const combustibleInput = await screen.findByLabelText(/combustible/i);
    const kmInput = screen.getByLabelText(/kilometraje/i);

    expect(combustibleInput).toBeDisabled();
    expect(kmInput).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: /guardar/i }),
    ).not.toBeInTheDocument();
  });

  it("all non-operador roles can still see the tab content", async () => {
    mockUser.rol = "supervisor";

    render(<VehicleLimitsTab />);

    expect(
      await screen.findByText(/límites mensuales/i),
    ).toBeInTheDocument();
  });

  // ── Loading state after vehicle select ────────────────────────────────

  it("shows loading skeletons while limits are being fetched after vehicle select", async () => {
    // Delay the limits fetch to keep it pending
    mockFetchLimites.mockReturnValue(new Promise(() => {}));

    render(<VehicleLimitsTab />);

    // Wait for vehicles to appear (useEffect for limits fires after render)
    await screen.findByText("ABC-123 — Fiat Cronos");

    // Skeleton should be visible while limits load — useEffect fires after paint
    await waitFor(() => {
      const skeletons = document.querySelectorAll(".skeleton");
      expect(skeletons.length).toBeGreaterThanOrEqual(2);
    });
  });

  // ── Vehicle switch refetches limits ──────────────────────────────────

  it("refetches limits when a different vehicle is selected", async () => {
    render(<VehicleLimitsTab />);

    // Wait for first vehicle limits to load
    await screen.findByLabelText(/combustible/i);
    expect(mockFetchLimites).toHaveBeenCalledTimes(1);

    // Select second vehicle
    const select = screen.getByRole("combobox", { name: /vehículo/i });
    await userEvent.selectOptions(select, "2");

    await waitFor(() => {
      expect(mockFetchLimites).toHaveBeenCalledTimes(2);
      expect(mockFetchLimites).toHaveBeenCalledWith("test-token", 2);
    });
  });
});
