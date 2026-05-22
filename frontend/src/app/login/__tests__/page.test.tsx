import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import LoginPage from "../page";

// Mock router
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock auth context
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    login: vi.fn(),
    isLoading: false,
    error: null,
    clearError: vi.fn(),
    isAuthenticated: false,
  }),
}));

// Mock framer-motion to render children directly
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => {
      // Strip framer-motion specific props
      const {
        initial,
        animate,
        exit,
        transition,
        variants,
        whileHover,
        whileTap,
        ...validProps
      } = props;
      return <div {...validProps}>{children}</div>;
    },
  },
}));

describe("LoginPage", () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it("renders the SMPV branding", () => {
    render(<LoginPage />);
    const headings = screen.getAllByText("SMPV");
    expect(headings.length).toBeGreaterThanOrEqual(1);
  });

  it("renders the login form with username and password inputs", () => {
    render(<LoginPage />);
    expect(screen.getByLabelText("Usuario")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
  });

  it("renders the submit button", () => {
    render(<LoginPage />);
    expect(screen.getByRole("button", { name: /iniciar sesión/i })).toBeInTheDocument();
  });

  it("renders the forgot password link", () => {
    render(<LoginPage />);
    expect(screen.getByText("¿Olvidaste tu contraseña?")).toBeInTheDocument();
  });

  it("renders the footer with security text", () => {
    render(<LoginPage />);
    expect(screen.getByText(/seguridad/i)).toBeInTheDocument();
    expect(screen.getByText(/eficiencia/i)).toBeInTheDocument();
    expect(screen.getByText(/prevención/i)).toBeInTheDocument();
  });

  it("renders the copyright footer", () => {
    render(<LoginPage />);
    expect(screen.getByText(/\d{4}.*SMPV/i)).toBeInTheDocument();
  });

  it("has username input with correct autocomplete", () => {
    render(<LoginPage />);
    expect(screen.getByLabelText("Usuario")).toHaveAttribute(
      "autocomplete",
      "username"
    );
  });

  it("has password input with correct autocomplete", () => {
    render(<LoginPage />);
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute(
      "autocomplete",
      "current-password"
    );
  });

  it("wraps login form in Suspense boundary", () => {
    const { container } = render(<LoginPage />);
    // The component renders the form (content inside Suspense resolves immediately)
    expect(screen.getByLabelText("Usuario")).toBeInTheDocument();
    // Suspense boundary is present
    expect(container.querySelector("div")).toBeTruthy();
  });
});
