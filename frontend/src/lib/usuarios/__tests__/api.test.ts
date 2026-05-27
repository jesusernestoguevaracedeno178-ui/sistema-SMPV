import { describe, it, expect, vi } from "vitest";

describe("API service - fetchUsers", () => {
  it("sends GET with auth headers using explicit token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([{ id: 1, username: "u1" }]),
    });
    vi.stubGlobal("fetch", mockFetch);

    const { fetchUsers } = await import("../api");
    const result = await fetchUsers("explicit-test-token");

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/users/"),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer explicit-test-token",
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
    await expect(fetchUsers("explicit-test-token")).rejects.toThrow("Forbidden");
  });

  it("throws generic error when no detail", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({}),
    }));

    const { fetchUsers } = await import("../api");
    await expect(fetchUsers("explicit-test-token")).rejects.toThrow("Error al cargar usuarios");
  });
});

describe("API service - deleteUser", () => {
  it("sends DELETE with auth headers using explicit token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", mockFetch);

    const { deleteUser } = await import("../api");
    await deleteUser(5, "explicit-test-token");

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/users/5/"),
      expect.objectContaining({
        method: "DELETE",
        headers: expect.objectContaining({
          Authorization: "Bearer explicit-test-token",
        }),
      }),
    );
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Cannot delete" }),
    }));

    const { deleteUser } = await import("../api");
    await expect(deleteUser(1, "explicit-test-token")).rejects.toThrow("Cannot delete");
  });

  it("propagates ProtectedError message from backend 400", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve({
        error: "No se puede eliminar: tiene 3 vehiculos asociados",
      }),
    }));

    const { deleteUser } = await import("../api");
    await expect(deleteUser(1, "explicit-test-token")).rejects.toThrow(
      "No se puede eliminar: tiene 3 vehiculos asociados",
    );
  });
});

describe("API service - createUser", () => {
  it("sends POST with user payload and explicit token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ id: 2, username: "newuser" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const { createUser } = await import("../api");
    const payload = { username: "newuser", email: "new@test.com", password: "Str0ng!Pass", rol: "operador" };
    const result = await createUser(payload, "explicit-test-token");

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/users/"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(payload),
        headers: expect.objectContaining({
          Authorization: "Bearer explicit-test-token",
        }),
      }),
    );
    expect(result).toEqual({ id: 2, username: "newuser" });
  });
});
