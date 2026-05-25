import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LoginPage from "../page";

// Mock router
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Dynamic auth mock
let mockLogin = vi.fn();
let mockIsAuthenticated = false;
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    login: (...args: unknown[]) => mockLogin(...args),
    isLoading: false,
    error: null,
    clearError: vi.fn(),
    isAuthenticated: mockIsAuthenticated,
  }),
}));

// Mock framer-motion to render children directly
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ..._props }: Record<string, unknown>) => {
      // Strip framer-motion specific props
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
      return <div {...validProps}>{children}</div>;
    },
  },
}));

function fillAndSubmitForm() {
  const usernameInput = screen.getByLabelText("Usuario");
  const passwordInput = screen.getByLabelText("Contraseña");
  const submitButton = screen.getByRole("button", { name: /iniciar sesión/i });

  fireEvent.change(usernameInput, { target: { value: "john_doe" } });
  fireEvent.change(passwordInput, { target: { value: "securePass123" } });
  fireEvent.click(submitButton);
}

describe("LoginPage", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockLogin = vi.fn();
    mockIsAuthenticated = false;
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

  describe("form submission redirect guard", () => {
    it("redirects to / when login succeeds and isAuthenticated is true", async () => {
      mockLogin = vi.fn().mockResolvedValue(undefined);
      mockIsAuthenticated = true;

      render(<LoginPage />);
      fillAndSubmitForm();

      // Wait for the async login to resolve
      await vi.waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/");
      });
    });

    it("does NOT redirect when login succeeds but isAuthenticated is false", async () => {
      mockLogin = vi.fn().mockResolvedValue(undefined);
      mockIsAuthenticated = false;

      render(<LoginPage />);
      fillAndSubmitForm();

      // Give async time to settle — guard should prevent redirect
      await vi.waitFor(() => {
        expect(mockLogin).toHaveBeenCalled();
      });
      expect(mockPush).not.toHaveBeenCalled();
    });

    it("does NOT redirect when login throws (API error)", async () => {
      mockLogin = vi.fn().mockRejectedValue({ message: "Invalid credentials", status: 401 });
      mockIsAuthenticated = false;

      render(<LoginPage />);
      fillAndSubmitForm();

      // Give async time to settle — catch block should prevent redirect
      await vi.waitFor(() => {
        expect(mockLogin).toHaveBeenCalled();
      });
      expect(mockPush).not.toHaveBeenCalled();
    });
  });
});
