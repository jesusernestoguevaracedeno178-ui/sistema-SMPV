import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { login, refreshAccessToken } from "../api";

describe("login API", () => {
  const originalEnv = process.env.NEXT_PUBLIC_API_URL;

  beforeEach(() => {
    vi.resetModules();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_API_URL = originalEnv;
    vi.restoreAllMocks();
  });

  it("returns tokens on 200 response", async () => {
    const mockTokens = { access: "abc123", refresh: "def456" };
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockTokens),
    });

    const result = await login({ username: "john_doe", password: "securePass123" });

    expect(result).toEqual(mockTokens);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/login/"),
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "john_doe", password: "securePass123" }),
      })
    );
  });

  it("throws ApiError on non-2xx response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ detail: "Invalid credentials" }),
    });

    await expect(
      login({ username: "john_doe", password: "wrongpass" })
    ).rejects.toMatchObject({
      message: "Invalid credentials",
      status: 401,
    });
  });

  it("throws with generic message when error body is not JSON", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error("Not JSON")),
    });

    await expect(
      login({ username: "john_doe", password: "securePass123" })
    ).rejects.toMatchObject({
      message: "Login failed",
      status: 500,
    });
  });

  it("throws on network error", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new TypeError("Network request failed")
    );

    await expect(
      login({ username: "john_doe", password: "securePass123" })
    ).rejects.toThrow("Network request failed");
  });
});

describe("refreshAccessToken", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns new tokens on 200 response", async () => {
    const mockTokens = { access: "new_access", refresh: "new_refresh" };
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockTokens),
    });

    const result = await refreshAccessToken("valid_refresh_token");

    expect(result).toEqual(mockTokens);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/token/refresh/"),
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: "valid_refresh_token" }),
      })
    );
  });

  it("throws ApiError with detail on 4xx response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ detail: "Token is invalid or expired" }),
    });

    await expect(
      refreshAccessToken("expired_refresh")
    ).rejects.toMatchObject({
      message: "Token is invalid or expired",
      status: 401,
    });
  });

  it("throws with default message when error body is not JSON", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error("Not JSON")),
    });

    await expect(
      refreshAccessToken("bad_token")
    ).rejects.toMatchObject({
      message: "Token refresh failed",
      status: 500,
    });
  });

  it("throws on network error", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new TypeError("Network request failed")
    );

    await expect(
      refreshAccessToken("any_token")
    ).rejects.toThrow("Network request failed");
  });
});
