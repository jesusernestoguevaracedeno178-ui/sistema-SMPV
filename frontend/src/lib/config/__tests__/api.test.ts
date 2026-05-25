import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { changePassword } from "../api";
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
          old_password: "oldPass123",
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
          old_password: ["Current password is incorrect"],
        }),
    });

    await expect(
      changePassword("token", "wrongOld", "newPass"),
    ).rejects.toMatchObject({
      message: "Current password is incorrect",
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
      message: "Password change failed",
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
