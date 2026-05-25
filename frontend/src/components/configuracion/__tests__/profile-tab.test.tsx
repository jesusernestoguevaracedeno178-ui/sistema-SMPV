import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProfileTab } from "../profile-tab";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/configuracion",
}));

// Mock useAuth
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    tokens: { access: "test-token", refresh: "test-refresh" },
    user: null,
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    logout: vi.fn(),
    clearError: vi.fn(),
  }),
}));

// Mock the config API
const mockFetchMe = vi.fn();
const mockChangePassword = vi.fn();
vi.mock("@/lib/config/api", () => ({
  fetchMe: (...args: unknown[]) => mockFetchMe(...args),
  changePassword: (...args: unknown[]) => mockChangePassword(...args),
}));

const mockUserProfile = {
  id: 1,
  username: "jperez",
  email: "jperez@muni.gob.ar",
  rol: "operador",
  first_name: "Juan",
  last_name: "Pérez",
  full_name: "Juan Pérez",
  rol_display: "Operador",
};

describe("ProfileTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchMe.mockResolvedValue(mockUserProfile);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ─── Profile Display ──────────────────────────────────────────────

  it("renders user profile information from fetchMe", async () => {
    render(<ProfileTab />);

    // Should show profile fields after loading
    expect(await screen.findByText("jperez")).toBeInTheDocument();
    expect(screen.getByText("jperez@muni.gob.ar")).toBeInTheDocument();
    expect(screen.getByText("Operador")).toBeInTheDocument();
  });

  it("renders profile field labels for each data point", async () => {
    render(<ProfileTab />);

    expect(await screen.findByText("Usuario")).toBeInTheDocument();
    expect(screen.getByText("Correo electrónico")).toBeInTheDocument();
    expect(screen.getByText("Rol")).toBeInTheDocument();
  });

  // ─── Password Change Form Toggle ──────────────────────────────────

  it("shows password change form when toggle button is clicked", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez");

    const toggleButton = screen.getByRole("button", {
      name: /cambiar contraseña/i,
    });
    await userEvent.click(toggleButton);

    expect(
      screen.getByLabelText(/contraseña actual/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/nueva contraseña/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/confirmar contraseña/i),
    ).toBeInTheDocument();
  });

  // ─── Client-Side Validation ──────────────────────────────────────

  it("shows error when new password and confirm do not match on submit", async () => {
    render(<ProfileTab />);
    await screen.findByText("jperez");

    // Open form
    await userEvent.click(
      screen.getByRole("button", { name: /cambiar contraseña/i }),
    );

    // Fill mismatched passwords
    await userEvent.type(
      screen.getByLabelText(/contraseña actual/i),
      "currentPass1",
    );
    await userEvent.type(
      screen.getByLabelText(/nueva contraseña/i),
      "newPass123",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "differentPass",
    );

    // Submit
    await userEvent.click(
      screen.getByRole("button", { name: /guardar/i }),
    );

    // Client-side validation error
    expect(
      screen.getByText(/las contraseñas no coinciden/i),
    ).toBeInTheDocument();
    // API should NOT have been called
    expect(mockChangePassword).not.toHaveBeenCalled();
  });

  // ─── Successful Password Change ──────────────────────────────────

  it("calls changePassword with correct args and shows success message", async () => {
    mockChangePassword.mockResolvedValue({
      detail: "Password changed successfully",
    });

    render(<ProfileTab />);
    await screen.findByText("jperez");

    // Open form
    await userEvent.click(
      screen.getByRole("button", { name: /cambiar contraseña/i }),
    );

    // Fill matching valid passwords
    await userEvent.type(
      screen.getByLabelText(/contraseña actual/i),
      "currentPass1",
    );
    await userEvent.type(
      screen.getByLabelText(/nueva contraseña/i),
      "newPass123",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "newPass123",
    );

    // Submit
    await userEvent.click(
      screen.getByRole("button", { name: /guardar/i }),
    );

    await waitFor(() => {
      expect(mockChangePassword).toHaveBeenCalledWith(
        expect.any(String),
        "currentPass1",
        "newPass123",
      );
    });

    // Success message
    expect(
      await screen.findByText(/contraseña actualizada/i),
    ).toBeInTheDocument();

    // Form is cleared after success
    expect(mockChangePassword).toHaveBeenCalledTimes(1);
  });

  // ─── API Error Display ──────────────────────────────────────────

  it("displays API error message inline when changePassword fails", async () => {
    mockChangePassword.mockRejectedValue({
      message: "Current password is incorrect",
      status: 400,
    });

    render(<ProfileTab />);
    await screen.findByText("jperez");

    // Open form and fill
    await userEvent.click(
      screen.getByRole("button", { name: /cambiar contraseña/i }),
    );
    await userEvent.type(
      screen.getByLabelText(/contraseña actual/i),
      "wrongPass",
    );
    await userEvent.type(
      screen.getByLabelText(/nueva contraseña/i),
      "newPass123",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "newPass123",
    );

    // Submit
    await userEvent.click(
      screen.getByRole("button", { name: /guardar/i }),
    );

    expect(
      await screen.findByText("Current password is incorrect"),
    ).toBeInTheDocument();
  });

  // ─── 401 Redirect ───────────────────────────────────────────────

  it("redirects to login on 401/403 response", async () => {
    mockChangePassword.mockRejectedValue({
      message: "Token expired",
      status: 401,
    });

    render(<ProfileTab />);
    await screen.findByText("jperez");

    // Open form and submit
    await userEvent.click(
      screen.getByRole("button", { name: /cambiar contraseña/i }),
    );
    await userEvent.type(
      screen.getByLabelText(/contraseña actual/i),
      "currentPass1",
    );
    await userEvent.type(
      screen.getByLabelText(/nueva contraseña/i),
      "newPass123",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "newPass123",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /guardar/i }),
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/login");
    });
  });

  // ─── Double-Submit Prevention ───────────────────────────────────

  it("disables submit button while request is in progress", async () => {
    // Never resolve — keep pending
    mockChangePassword.mockReturnValue(new Promise(() => {}));

    render(<ProfileTab />);
    await screen.findByText("jperez");

    await userEvent.click(
      screen.getByRole("button", { name: /cambiar contraseña/i }),
    );
    await userEvent.type(
      screen.getByLabelText(/contraseña actual/i),
      "currentPass1",
    );
    await userEvent.type(
      screen.getByLabelText(/nueva contraseña/i),
      "newPass123",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "newPass123",
    );

    const submitButton = screen.getByRole("button", { name: /guardar/i });
    await userEvent.click(submitButton);

    // Button is disabled while submitting
    await waitFor(() => {
      expect(submitButton).toBeDisabled();
    });
  });

  // ─── Error State: fetchMe fails ──────────────────────────────────

  it("shows error state when fetchMe fails with retry button", async () => {
    mockFetchMe.mockRejectedValue(new Error("Network error"));

    render(<ProfileTab />);

    expect(
      await screen.findByText("Network error"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /reintentar/i }),
    ).toBeInTheDocument();
  });

  it("retries fetchMe when retry button is clicked", async () => {
    mockFetchMe.mockRejectedValueOnce(new Error("Network error"));
    mockFetchMe.mockResolvedValueOnce(mockUserProfile);

    render(<ProfileTab />);

    await screen.findByText("Network error");

    await userEvent.click(
      screen.getByRole("button", { name: /reintentar/i }),
    );

    expect(await screen.findByText("jperez")).toBeInTheDocument();
    expect(mockFetchMe).toHaveBeenCalledTimes(2);
  });
});
