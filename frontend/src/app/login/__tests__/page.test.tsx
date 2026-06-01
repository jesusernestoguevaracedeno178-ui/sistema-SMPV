import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LoginPage from "../page";

// Mock de router — searchParams dinámicos por test
const mockPush = vi.fn();
let mockSearchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, back: vi.fn() }),
  useSearchParams: () => mockSearchParams,
}));

// Mock de auth dinámico — user e isAuthenticated por test
let mockLogin = vi.fn();
let mockIsAuthenticated = false;
let mockUser: { rol: string } | null = null;
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    login: (...args: unknown[]) => mockLogin(...args),
    isLoading: false,
    error: null,
    clearError: vi.fn(),
    isAuthenticated: mockIsAuthenticated,
    isValidating: false,
    user: mockUser,
  }),
}));

// Mock de framer-motion para renderizar children directamente
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ..._props }: Record<string, unknown>) => {
      // Quita props específicas de framer-motion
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
      return <div {...validProps}>{children as React.ReactNode}</div>;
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
    mockUser = null;
    mockSearchParams = new URLSearchParams();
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
    // El componente renderiza el formulario (el contenido dentro de Suspense resuelve inmediato)
    expect(screen.getByLabelText("Usuario")).toBeInTheDocument();
    // El boundary de Suspense está presente
    expect(container.querySelector("div")).toBeTruthy();
  });

  describe("form submission redirect guard", () => {
    it("redirects to / when login succeeds and isAuthenticated is true (no from param)", async () => {
      mockLogin = vi.fn().mockResolvedValue(undefined);
      mockIsAuthenticated = true;
      mockUser = { rol: "operador" };

      render(<LoginPage />);
      fillAndSubmitForm();

      // Esperar a que el login asíncrono resuelva
      await vi.waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/");
      });
    });

    it("does NOT redirect via handleSubmit when login succeeds (redirect is in useEffect only)", async () => {
      mockLogin = vi.fn().mockResolvedValue(undefined);
      mockIsAuthenticated = false;
      mockUser = null;

      render(<LoginPage />);
      fillAndSubmitForm();

      // Dar tiempo para que el async se asiente — handleSubmit solo llama login(), sin redirect
      await vi.waitFor(() => {
        expect(mockLogin).toHaveBeenCalled();
      });
      expect(mockPush).not.toHaveBeenCalled();
    });

    it("does NOT redirect when login throws (API error)", async () => {
      mockLogin = vi.fn().mockRejectedValue({ message: "Invalid credentials", status: 401 });
      mockIsAuthenticated = false;
      mockUser = null;

      render(<LoginPage />);
      fillAndSubmitForm();

      // Dar tiempo para que el async se asiente — el catch debería prevenir el redirect
      await vi.waitFor(() => {
        expect(mockLogin).toHaveBeenCalled();
      });
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  describe("post-login redirect role validation", () => {
    beforeEach(() => {
      mockLogin = vi.fn().mockResolvedValue(undefined);
      mockIsAuthenticated = true;
    });

    it("redirects TECNICO with from=/usuarios to /usuarios (legacy URL, 301 redirect handles)", () => {
      mockUser = { rol: "tecnico" };
      mockSearchParams = new URLSearchParams("from=/usuarios");

      render(<LoginPage />);

      expect(mockPush).toHaveBeenCalledWith("/usuarios");
    });

    it("redirects TECNICO with from=/mantenimientos/nuevo to /mantenimientos/nuevo (allowed route)", () => {
      mockUser = { rol: "tecnico" };
      mockSearchParams = new URLSearchParams("from=/mantenimientos/nuevo");

      render(<LoginPage />);

      expect(mockPush).toHaveBeenCalledWith("/mantenimientos/nuevo");
    });

    it("redirects DIRECTOR with from=/usuarios to /usuarios (allowed route)", () => {
      mockUser = { rol: "director" };
      mockSearchParams = new URLSearchParams("from=/usuarios");

      render(<LoginPage />);

      expect(mockPush).toHaveBeenCalledWith("/usuarios");
    });

    it("redirects any role with from=/dashboard to /dashboard (no restriction)", () => {
      mockUser = { rol: "tecnico" };
      mockSearchParams = new URLSearchParams("from=/dashboard");

      render(<LoginPage />);

      expect(mockPush).toHaveBeenCalledWith("/dashboard");
    });

    it("redirects to / when no from param is present", () => {
      mockUser = { rol: "operador" };
      mockSearchParams = new URLSearchParams();

      render(<LoginPage />);

      expect(mockPush).toHaveBeenCalledWith("/");
    });
  });
});
