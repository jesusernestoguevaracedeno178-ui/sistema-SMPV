import { describe, it, expect, vi, beforeEach } from "vitest";

const mockLocalStorage: Record<string, string> = {};

beforeEach(() => {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => mockLocalStorage[key] ?? null,
    setItem: (key: string, value: string) => { mockLocalStorage[key] = value; },
    removeItem: (key: string) => { delete mockLocalStorage[key]; },
    clear: () => { Object.keys(mockLocalStorage).forEach(k => delete mockLocalStorage[k]); },
    length: 0,
    key: () => null,
  });
  mockLocalStorage.auth_tokens = JSON.stringify({
    access: "test-access-token",
    refresh: "test-refresh-token",
  });
  vi.restoreAllMocks();
});

describe("API service - fetchUsers", () => {
  it("sends GET with auth headers", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([{ id: 1, username: "u1" }]),
    });
    vi.stubGlobal("fetch", mockFetch);

    const { fetchUsers } = await import("../api");
    const result = await fetchUsers();

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/users/"),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-access-token",
        }),
      }),
    );
    expect(result).toEqual([{ id: 1, username: "u1" }]);
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ detail: "Forbidden" }),
    }));

    const { fetchUsers } = await import("../api");
    await expect(fetchUsers()).rejects.toThrow("Forbidden");
  });

  it("throws generic error when no detail", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({}),
    }));

    const { fetchUsers } = await import("../api");
    await expect(fetchUsers()).rejects.toThrow("Error al cargar usuarios");
  });
});

describe("API service - deleteUser", () => {
  it("sends DELETE with auth headers", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", mockFetch);

    const { deleteUser } = await import("../api");
    await deleteUser(5);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/users/5/"),
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Cannot delete" }),
    }));

    const { deleteUser } = await import("../api");
    await expect(deleteUser(1)).rejects.toThrow("Cannot delete");
  });
});

describe("API service - createUser", () => {
  it("sends POST with user payload", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ id: 2, username: "newuser" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const { createUser } = await import("../api");
    const payload = { username: "newuser", email: "new@test.com", password: "Str0ng!Pass", rol: "operador" };
    const result = await createUser(payload);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/users/"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
    expect(result).toEqual({ id: 2, username: "newuser" });
  });
});
