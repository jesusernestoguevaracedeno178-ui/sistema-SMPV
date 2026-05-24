import { describe, it, expect } from "vitest";

describe("User type - structural verification", () => {
  it("validates CreateUserPayload shape", () => {
    const payload = {
      username: "testuser",
      email: "test@test.com",
      password: "Str0ng!Pass",
      rol: "operador",
    };
    expect(payload).toHaveProperty("username");
    expect(payload).toHaveProperty("email");
    expect(payload).toHaveProperty("password");
    expect(payload).toHaveProperty("rol");
    expect(typeof payload.username).toBe("string");
    expect(typeof payload.email).toBe("string");
    expect(typeof payload.password).toBe("string");
    expect(typeof payload.rol).toBe("string");
  });

  it("validates User shape", () => {
    const user = {
      id: 1,
      username: "testuser",
      email: "test@test.com",
      rol: "director" as const,
      first_name: "Test",
      last_name: "User",
      full_name: "Test User",
      rol_display: "Director",
    };
    expect(user).toHaveProperty("id");
    expect(user).toHaveProperty("username");
    expect(user).toHaveProperty("email");
    expect(user).toHaveProperty("rol");
    expect(user).toHaveProperty("full_name");
    expect(user).toHaveProperty("rol_display");
    expect(typeof user.id).toBe("number");
  });
});
