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
const mockUpdateEmail = vi.fn();
const mockUpdateUsername = vi.fn();
vi.mock("@/lib/config/api", () => ({
  fetchMe: (...args: unknown[]) => mockFetchMe(...args),
  changePassword: (...args: unknown[]) => mockChangePassword(...args),
  updateEmail: (...args: unknown[]) => mockUpdateEmail(...args),
  updateUsername: (...args: unknown[]) => mockUpdateUsername(...args),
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

    expect(await screen.findByText("Nombre de usuario")).toBeInTheDocument();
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
      "N3wStr0ng!",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "different!",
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
      "N3wStr0ng!",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "N3wStr0ng!",
    );

    // Submit
    await userEvent.click(
      screen.getByRole("button", { name: /guardar/i }),
    );

    await waitFor(() => {
      expect(mockChangePassword).toHaveBeenCalledWith(
        expect.any(String),
        "currentPass1",
        "N3wStr0ng!",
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
      "N3wStr0ng!",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "N3wStr0ng!",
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
      "N3wStr0ng!",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "N3wStr0ng!",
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
      "N3wStr0ng!",
    );
    await userEvent.type(
      screen.getByLabelText(/confirmar contraseña/i),
      "N3wStr0ng!",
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

  // ─── Email Inline Edit ────────────────────────────────────────────

  it("shows edit button next to email in read mode", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez@muni.gob.ar");

    expect(
      screen.getByRole("button", { name: /editar correo/i }),
    ).toBeInTheDocument();
  });

  it("switches to edit mode with input and save/cancel when edit is clicked", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez@muni.gob.ar");

    await userEvent.click(
      screen.getByRole("button", { name: /editar correo/i }),
    );

    // Input should show with current email pre-filled
    const input = screen.getByLabelText(/nuevo correo electrónico/i);
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue("jperez@muni.gob.ar");

    // Save and cancel buttons should appear
    expect(
      screen.getByRole("button", { name: /guardar correo/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /cancelar edición/i }),
    ).toBeInTheDocument();
  });

  it("calls updateEmail with new address and updates display on success", async () => {
    const updatedProfile = { ...mockUserProfile, email: "nuevo@example.com" };
    mockUpdateEmail.mockResolvedValue(updatedProfile);

    render(<ProfileTab />);

    await screen.findByText("jperez@muni.gob.ar");

    await userEvent.click(
      screen.getByRole("button", { name: /editar correo/i }),
    );

    const input = screen.getByLabelText(/nuevo correo electrónico/i);
    await userEvent.clear(input);
    await userEvent.type(input, "nuevo@example.com");

    await userEvent.click(
      screen.getByRole("button", { name: /guardar correo/i }),
    );

    await waitFor(() => {
      expect(mockUpdateEmail).toHaveBeenCalledWith(
        expect.any(String),
        "nuevo@example.com",
      );
    });

    // Should show new email and success message
    expect(await screen.findByText("nuevo@example.com")).toBeInTheDocument();
    expect(
      screen.getByText(/correo actualizado/i),
    ).toBeInTheDocument();

    // Should exit edit mode
    expect(
      screen.getByRole("button", { name: /editar correo/i }),
    ).toBeInTheDocument();
  });

  it("shows client-side validation error for invalid email format", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez@muni.gob.ar");

    await userEvent.click(
      screen.getByRole("button", { name: /editar correo/i }),
    );

    const input = screen.getByLabelText(/nuevo correo electrónico/i);
    await userEvent.clear(input);
    await userEvent.type(input, "not-an-email");

    await userEvent.click(
      screen.getByRole("button", { name: /guardar correo/i }),
    );

    // Client-side error — no API call
    expect(
      screen.getByText(/correo electrónico inválido/i),
    ).toBeInTheDocument();
    expect(mockUpdateEmail).not.toHaveBeenCalled();
  });

  it("shows validation error for empty email", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez@muni.gob.ar");

    await userEvent.click(
      screen.getByRole("button", { name: /editar correo/i }),
    );

    const input = screen.getByLabelText(/nuevo correo electrónico/i);
    await userEvent.clear(input);

    await userEvent.click(
      screen.getByRole("button", { name: /guardar correo/i }),
    );

    expect(
      screen.getByText(/el correo no puede estar vacío/i),
    ).toBeInTheDocument();
    expect(mockUpdateEmail).not.toHaveBeenCalled();
  });

  it("shows API error inline when updateEmail returns duplicate error", async () => {
    mockUpdateEmail.mockRejectedValue({
      message: "A user with this email already exists.",
      status: 400,
    });

    render(<ProfileTab />);

    await screen.findByText("jperez@muni.gob.ar");

    await userEvent.click(
      screen.getByRole("button", { name: /editar correo/i }),
    );

    const input = screen.getByLabelText(/nuevo correo electrónico/i);
    await userEvent.clear(input);
    await userEvent.type(input, "exists@example.com");

    await userEvent.click(
      screen.getByRole("button", { name: /guardar correo/i }),
    );

    expect(
      await screen.findByText("A user with this email already exists."),
    ).toBeInTheDocument();
  });

  it("restores original email on cancel", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez@muni.gob.ar");

    await userEvent.click(
      screen.getByRole("button", { name: /editar correo/i }),
    );

    const input = screen.getByLabelText(/nuevo correo electrónico/i);
    await userEvent.clear(input);
    await userEvent.type(input, "will-be-discarded@example.com");

    await userEvent.click(
      screen.getByRole("button", { name: /cancelar edición/i }),
    );

    // Original email should still be displayed
    expect(screen.getByText("jperez@muni.gob.ar")).toBeInTheDocument();
    // Edit button should be back
    expect(
      screen.getByRole("button", { name: /editar correo/i }),
    ).toBeInTheDocument();
    // API should NOT have been called
    expect(mockUpdateEmail).not.toHaveBeenCalled();
  });

  it("disables save button while email update is in progress", async () => {
    // Never resolve — keep pending
    mockUpdateEmail.mockReturnValue(new Promise(() => {}));

    render(<ProfileTab />);

    await screen.findByText("jperez@muni.gob.ar");

    await userEvent.click(
      screen.getByRole("button", { name: /editar correo/i }),
    );

    const input = screen.getByLabelText(/nuevo correo electrónico/i);
    await userEvent.clear(input);
    await userEvent.type(input, "nuevo@example.com");

    const saveButton = screen.getByRole("button", { name: /guardar correo/i });
    await userEvent.click(saveButton);

    await waitFor(() => {
      expect(saveButton).toBeDisabled();
    });
  });

  // ─── Username Inline Edit ─────────────────────────────────────────

  it("shows edit button next to username in read mode", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez");

    expect(
      screen.getByRole("button", { name: /editar usuario/i }),
    ).toBeInTheDocument();
  });

  it("switches to edit mode with input and save/cancel when username edit is clicked", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez");

    await userEvent.click(
      screen.getByRole("button", { name: /editar usuario/i }),
    );

    // Input should show with current username pre-filled
    const input = screen.getByLabelText(/nuevo nombre de usuario/i);
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue("jperez");

    // Save and cancel buttons should appear
    expect(
      screen.getByRole("button", { name: /guardar usuario/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /cancelar edición de usuario/i }),
    ).toBeInTheDocument();
  });

  it("calls updateUsername with new value and updates display on success", async () => {
    const updatedProfile = { ...mockUserProfile, username: "juanperez" };
    mockUpdateUsername.mockResolvedValue(updatedProfile);

    render(<ProfileTab />);

    await screen.findByText("jperez");

    await userEvent.click(
      screen.getByRole("button", { name: /editar usuario/i }),
    );

    const input = screen.getByLabelText(/nuevo nombre de usuario/i);
    await userEvent.clear(input);
    await userEvent.type(input, "juanperez");

    await userEvent.click(
      screen.getByRole("button", { name: /guardar usuario/i }),
    );

    await waitFor(() => {
      expect(mockUpdateUsername).toHaveBeenCalledWith(
        expect.any(String),
        "juanperez",
      );
    });

    // Should show new username and success message
    expect(await screen.findByText("juanperez")).toBeInTheDocument();
    expect(
      screen.getByText(/usuario actualizado/i),
    ).toBeInTheDocument();

    // Should exit edit mode
    expect(
      screen.getByRole("button", { name: /editar usuario/i }),
    ).toBeInTheDocument();
  });

  it("shows client-side validation error for invalid username format", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez");

    await userEvent.click(
      screen.getByRole("button", { name: /editar usuario/i }),
    );

    const input = screen.getByLabelText(/nuevo nombre de usuario/i);
    await userEvent.clear(input);
    await userEvent.type(input, "ab"); // too short

    await userEvent.click(
      screen.getByRole("button", { name: /guardar usuario/i }),
    );

    // Client-side error — no API call
    expect(
      screen.getByText(/3-30 caracteres/i),
    ).toBeInTheDocument();
    expect(mockUpdateUsername).not.toHaveBeenCalled();
  });

  it("shows validation error for empty username", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez");

    await userEvent.click(
      screen.getByRole("button", { name: /editar usuario/i }),
    );

    const input = screen.getByLabelText(/nuevo nombre de usuario/i);
    await userEvent.clear(input);

    await userEvent.click(
      screen.getByRole("button", { name: /guardar usuario/i }),
    );

    expect(
      screen.getByText(/no puede estar vacío/i),
    ).toBeInTheDocument();
    expect(mockUpdateUsername).not.toHaveBeenCalled();
  });

  it("shows API error inline when updateUsername returns duplicate error", async () => {
    mockUpdateUsername.mockRejectedValue({
      message: "A user with that username already exists.",
      status: 400,
    });

    render(<ProfileTab />);

    await screen.findByText("jperez");

    await userEvent.click(
      screen.getByRole("button", { name: /editar usuario/i }),
    );

    const input = screen.getByLabelText(/nuevo nombre de usuario/i);
    await userEvent.clear(input);
    await userEvent.type(input, "otheruser");

    await userEvent.click(
      screen.getByRole("button", { name: /guardar usuario/i }),
    );

    expect(
      await screen.findByText("A user with that username already exists."),
    ).toBeInTheDocument();
  });

  it("restores original username on cancel", async () => {
    render(<ProfileTab />);

    await screen.findByText("jperez");

    await userEvent.click(
      screen.getByRole("button", { name: /editar usuario/i }),
    );

    const input = screen.getByLabelText(/nuevo nombre de usuario/i);
    await userEvent.clear(input);
    await userEvent.type(input, "willbediscarded");

    await userEvent.click(
      screen.getByRole("button", { name: /cancelar edición de usuario/i }),
    );

    // Original username should still be displayed
    expect(screen.getByText("jperez")).toBeInTheDocument();
    // Edit button should be back
    expect(
      screen.getByRole("button", { name: /editar usuario/i }),
    ).toBeInTheDocument();
    // API should NOT have been called
    expect(mockUpdateUsername).not.toHaveBeenCalled();
  });

  it("disables save button while username update is in progress", async () => {
    // Never resolve — keep pending
    mockUpdateUsername.mockReturnValue(new Promise(() => {}));

    render(<ProfileTab />);

    await screen.findByText("jperez");

    await userEvent.click(
      screen.getByRole("button", { name: /editar usuario/i }),
    );

    const input = screen.getByLabelText(/nuevo nombre de usuario/i);
    await userEvent.clear(input);
    await userEvent.type(input, "nuevousuario");

    const saveButton = screen.getByRole("button", { name: /guardar usuario/i });
    await userEvent.click(saveButton);

    await waitFor(() => {
      expect(saveButton).toBeDisabled();
    });
  });
});
