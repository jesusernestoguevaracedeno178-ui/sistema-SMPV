import { describe, it, expect, vi, beforeEach, type Mock, type MockedFunction } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { VehiculoHeader } from "../vehiculo-header";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";

// Mock de los hooks useAuth y useRouter
vi.mock("@/lib/auth/context", () => ({
  useAuth: vi.fn()
}));
vi.mock("next/navigation", () => ({
  useRouter: vi.fn()
}));

describe("VehiculoHeader", () => {
  const defaultProps = {
    searchQuery: "",
    onSearchChange: vi.fn(),
    statusFilter: "todos" as const,
    onStatusFilterChange: vi.fn(),
  };

  beforeEach(() => {
    // Mock de useAuth para devolver usuario con rol DIRECTOR por defecto
    (useAuth as Mock).mockReturnValue({
      user: {
        id: 1,
        username: "testuser",
        email: "test@test.com",
        full_name: "Test User",
        first_name: "Test",
        last_name: "User",
        rol: "director",
        rol_display: "Director",
      },
      tokens: { access: "test-token", refresh: "test-refresh" },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });
    
    // Mock de useRouter
    (useRouter as Mock).mockReturnValue({
      push: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
    });
  });

  it("renders the title 'Gestión de Vehículos'", () => {
    render(<VehiculoHeader {...defaultProps} />);
    expect(screen.getByText("Gestión de Vehículos")).toBeInTheDocument();
  });

  it("renders the description text", () => {
    render(<VehiculoHeader {...defaultProps} />);
    expect(
      screen.getByText(/gestiona tu flota de vehículos/i),
    ).toBeInTheDocument();
  });

  it("renders a search input with search placeholder", () => {
    render(<VehiculoHeader {...defaultProps} />);
    const input = screen.getByPlaceholderText(/buscar por placa o modelo/i);
    expect(input).toBeInTheDocument();
  });

  it("fires onSearchChange when typing in the search input", () => {
    const onSearchChange = vi.fn();
    render(<VehiculoHeader {...defaultProps} onSearchChange={onSearchChange} />);
    const input = screen.getByPlaceholderText(/buscar por placa o modelo/i);
    fireEvent.change(input, { target: { value: "ABC" } });
    expect(onSearchChange).toHaveBeenCalledWith("ABC");
  });

  it("renders a status filter dropdown with options", () => {
    render(<VehiculoHeader {...defaultProps} />);
    const select = screen.getByRole("combobox", { name: /estado/i });
    expect(select).toBeInTheDocument();
    expect(select).toHaveValue("todos");

    // Verify options exist
    expect(screen.getByRole("option", { name: "Todos" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Activo" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "En taller" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Fuera de servicio" })).toBeInTheDocument();
  });

  it("fires onStatusFilterChange when selecting a status", () => {
    const onStatusFilterChange = vi.fn();
    render(
      <VehiculoHeader
        {...defaultProps}
        onStatusFilterChange={onStatusFilterChange}
      />,
    );
    const select = screen.getByRole("combobox", { name: /estado/i });
    fireEvent.change(select, { target: { value: "activo" } });
    expect(onStatusFilterChange).toHaveBeenCalledWith("activo");
  });

  it("renders the action buttons", () => {
    render(<VehiculoHeader {...defaultProps} />);
    expect(
      screen.getByRole("button", { name: /registrar vehículo/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /exportar/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /filtros/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /generar reporte/i }),
    ).toBeInTheDocument();
  });

  it("passes searchQuery as value to the search input", () => {
    render(<VehiculoHeader {...defaultProps} searchQuery="ABC123" />);
    const input = screen.getByPlaceholderText(/buscar por placa o modelo/i);
    expect(input).toHaveValue("ABC123");
  });

  it("selects the correct status filter option from props", () => {
    render(
      <VehiculoHeader {...defaultProps} statusFilter="en_taller" />,
    );
    const select = screen.getByRole("combobox", { name: /estado/i });
    expect(select).toHaveValue("en_taller");
  });

  it("shows a subtle spinner indicator when searching is true", () => {
    render(<VehiculoHeader {...defaultProps} searching={true} />);

    // Should render a loader/spinner element (the search icon or a separate spinner)
    const searchInput = screen.getByPlaceholderText(/buscar por placa o modelo/i);
    expect(searchInput).toBeInTheDocument();
    // The input should have a searching-related data-testid or the parent should
    const loaderContainer = screen.getByTestId("searching-indicator");
    expect(loaderContainer).toBeInTheDocument();
  });

  it("does not show searching indicator when searching is false/undefined", () => {
    render(<VehiculoHeader {...defaultProps} searching={false} />);

    expect(screen.queryByTestId("searching-indicator")).not.toBeInTheDocument();
  });
});
