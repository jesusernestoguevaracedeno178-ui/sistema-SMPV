import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "../header";

// Mock useAuth for UserMenu
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      username: "cmendoza",
      email: "carlos@example.com",
      rol: "admin",
      first_name: "Carlos",
      last_name: "Mendoza",
      full_name: "Carlos Mendoza",
      rol_display: "Administrador de Flota",
    },
    logout: vi.fn(),
    tokens: { access: "test", refresh: "test" },
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    clearError: vi.fn(),
  }),
}));

// Mock useRouter for UserMenu
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("Header", () => {
  it("renders search bar with placeholder", () => {
    render(<Header />);

    const searchInput = screen.getByPlaceholderText(
      "Buscar vehículos, mantenimientos..."
    );
    expect(searchInput).toBeInTheDocument();
    expect(searchInput).toHaveAttribute("type", "text");
  });

  it("renders current date in Spanish format", () => {
    render(<Header />);

    // We can't test the exact date, but we can verify a date element exists
    const dateElement = screen.getByTestId("current-date");
    expect(dateElement).toBeInTheDocument();
    // Should contain some word from today's date
    expect(dateElement.textContent).toMatch(/mayo|2026/i);
  });

  it("renders system status indicator as green", () => {
    render(<Header />);

    const statusIndicator = screen.getByTestId("system-status");
    expect(statusIndicator).toBeInTheDocument();
    expect(statusIndicator).toHaveTextContent(/sistema|operativo|online/i);
  });

  it("renders notification bell with badge", () => {
    render(<Header />);

    const bell = screen.getByTestId("notification-bell");
    expect(bell).toBeInTheDocument();
    // Should have a badge/indicator for unread count
    const badge = screen.getByTestId("notification-badge");
    expect(badge).toBeInTheDocument();
  });

  it("renders search icon inside search bar", () => {
    render(<Header />);

    const searchContainer = screen.getByTestId("search-container");
    expect(searchContainer).toBeInTheDocument();
    // Search icon should be inside the container
    const searchIcon = searchContainer.querySelector("svg");
    expect(searchIcon).toBeTruthy();
  });

  it("shows no badge when notificationCount is 0", () => {
    render(<Header notificationCount={0} />);

    const badge = screen.queryByTestId("notification-badge");
    expect(badge).not.toBeInTheDocument();
  });

  it("shows 99+ when notificationCount exceeds 99", () => {
    render(<Header notificationCount={150} />);

    const badge = screen.getByTestId("notification-badge");
    expect(badge).toHaveTextContent("99+");
  });

});
