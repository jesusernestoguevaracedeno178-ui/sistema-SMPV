import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { changePassword, updateEmail, fetchPreferences, updatePreferences } from "../api";
import type { ApiError } from "../types";

describe("changePassword API", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends POST to /api/auth/me/change-password/ with correct headers", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ detail: "Password changed successfully" }),
    });

    await changePassword("valid_token", "oldPass123", "newPass456");

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/me/change-password/"),
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid_token",
        },
        body: JSON.stringify({
          current_password: "oldPass123",
          new_password: "newPass456",
        }),
      }),
    );
  });

  it("returns success detail on 200 response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ detail: "Password changed successfully" }),
    });

    const result = await changePassword("token", "oldPass", "newPass");

    expect(result).toEqual({ detail: "Password changed successfully" });
  });

  it("throws ApiError with field errors on 400 response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 400,
      json: () =>
        Promise.resolve({
          current_password: ["La contraseña actual es incorrecta."],
        }),
    });

    await expect(
      changePassword("token", "wrongOld", "newPass"),
    ).rejects.toMatchObject({
      message: "La contraseña actual es incorrecta.",
      status: 400,
    });
  });

  it("throws ApiError with generic message when error body is not JSON", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error("Not JSON")),
    });

    await expect(
      changePassword("token", "oldPass", "newPass"),
    ).rejects.toMatchObject({
      message: "Error al cambiar la contraseña",
      status: 500,
    });
  });

  it("throws on network error", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new TypeError("Network request failed"),
    );

    await expect(
      changePassword("token", "oldPass", "newPass"),
    ).rejects.toThrow("Network request failed");
  });
});

describe("updateEmail API", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends PATCH to /api/auth/me/ with correct body and headers", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ id: 1, email: "new@example.com" }),
    });

    await updateEmail("token", "new@example.com");

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/me/"),
      expect.objectContaining({
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer token",
        },
        body: JSON.stringify({ email: "new@example.com" }),
      }),
    );
  });

  it("returns updated user profile on success", async () => {
    const updatedProfile = {
      id: 1,
      username: "jperez",
      email: "new@example.com",
      rol: "operador",
    };
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(updatedProfile),
    });

    const result = await updateEmail("token", "new@example.com");

    expect(result).toEqual(updatedProfile);
  });

  it("throws ApiError with field error on duplicate email", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 400,
      json: () =>
        Promise.resolve({
          email: ["Ya existe un usuario con este correo electrónico."],
        }),
    });

    await expect(
      updateEmail("token", "exists@example.com"),
    ).rejects.toMatchObject({
      message: "Ya existe un usuario con este correo electrónico.",
      status: 400,
    });
  });

  it("throws ApiError with generic message when error JSON parse fails", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error("Not JSON")),
    });

    await expect(
      updateEmail("token", "test@example.com"),
    ).rejects.toMatchObject({
      message: "Error al actualizar el correo",
      status: 500,
    });
  });

  it("throws on network error", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new TypeError("Network request failed"),
    );

    await expect(
      updateEmail("token", "test@example.com"),
    ).rejects.toThrow("Network request failed");
  });
});

describe("fetchPreferences API", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends GET to /api/auth/me/preferences/ with auth header", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ theme: "dark", font_size: "normal" }),
    });

    await fetchPreferences("token");

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/me/preferences/"),
      expect.objectContaining({
        headers: {
          Authorization: "Bearer token",
        },
      }),
    );
  });

  it("returns preferences on 200", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ theme: "light", font_size: "large" }),
    });

    const result = await fetchPreferences("token");

    expect(result).toEqual({ theme: "light", font_size: "large" });
  });

  it("throws ApiError on 401", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ detail: "Authentication credentials were not provided." }),
    });

    await expect(fetchPreferences("bad-token")).rejects.toMatchObject({
      message: "Authentication credentials were not provided.",
      status: 401,
    });
  });
});

describe("updatePreferences API", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends PATCH to /api/auth/me/preferences/ with partial body", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ theme: "light", font_size: "normal" }),
    });

    await updatePreferences("token", { theme: "light" });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/me/preferences/"),
      expect.objectContaining({
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer token",
        },
        body: JSON.stringify({ theme: "light" }),
      }),
    );
  });

  it("returns updated preferences on success", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ theme: "light", font_size: "large" }),
    });

    const result = await updatePreferences("token", {
      theme: "light",
      font_size: "large",
    });

    expect(result).toEqual({ theme: "light", font_size: "large" });
  });

  it("throws ApiError with field error on invalid value", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 400,
      json: () =>
        Promise.resolve({
          theme: ['"neon" is not a valid choice.'],
        }),
    });

    await expect(
      updatePreferences("token", { theme: "neon" as "dark" | "light" }),
    ).rejects.toMatchObject({
      message: '"neon" is not a valid choice.',
      status: 400,
    });
  });
});
