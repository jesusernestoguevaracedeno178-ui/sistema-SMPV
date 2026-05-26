import { describe, it, expect } from "vitest";
import { loginSchema, userCreateSchema, changePasswordSchema } from "../schema";

describe("loginSchema", () => {
  describe("valid input", () => {
    it("accepts valid credentials", () => {
      const result = loginSchema.safeParse({
        username: "john_doe",
        password: "securePass123",
      });
      expect(result.success).toBe(true);
    });

    it("accepts username with dots and hyphens", () => {
      const result = loginSchema.safeParse({
        username: "john.doe-123",
        password: "securePass123",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("username validation", () => {
    it("fails when username is too short", () => {
      const result = loginSchema.safeParse({
        username: "ab",
        password: "securePass123",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const errors = result.error.flatten();
        expect(errors.fieldErrors.username).toBeDefined();
      }
    });

    it("fails when username has invalid characters", () => {
      const result = loginSchema.safeParse({
        username: "john@doe!",
        password: "securePass123",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const errors = result.error.flatten();
        expect(errors.fieldErrors.username).toBeDefined();
      }
    });

    it("fails when username is empty", () => {
      const result = loginSchema.safeParse({
        username: "",
        password: "securePass123",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("password validation", () => {
    it("fails when password is too short", () => {
      const result = loginSchema.safeParse({
        username: "john_doe",
        password: "short",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const errors = result.error.flatten();
        expect(errors.fieldErrors.password).toBeDefined();
      }
    });

    it("fails when password is empty", () => {
      const result = loginSchema.safeParse({
        username: "john_doe",
        password: "",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("empty fields", () => {
    it("fails when both fields are empty", () => {
      const result = loginSchema.safeParse({
        username: "",
        password: "",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const errors = result.error.flatten();
        expect(errors.fieldErrors.username).toBeDefined();
        expect(errors.fieldErrors.password).toBeDefined();
      }
    });

    it("fails when fields are missing", () => {
      const result = loginSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });
});

describe("userCreateSchema", () => {
  it("accepts valid user data with strong password", () => {
    const result = userCreateSchema.safeParse({
      username: "operador1",
      email: "op1@example.com",
      password: "SecureP@ss1",
      rol: "operador",
    });
    expect(result.success).toBe(true);
  });

  it("rejects weak password with error at path ['password']", () => {
    const result = userCreateSchema.safeParse({
      username: "operador1",
      email: "op1@example.com",
      password: "weak",
      rol: "operador",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const pathIssues = result.error.issues.filter(
        (i) => i.path?.[0] === "password"
      );
      expect(pathIssues.length).toBeGreaterThan(0);
    }
  });

  it("rejects strong password that also fails min-length (login schema) but only requires min(1)", () => {
    // userCreateSchema only requires min(1), so very short should still fail
    const result = userCreateSchema.safeParse({
      username: "operador1",
      email: "op1@example.com",
      password: "",
      rol: "operador",
    });
    expect(result.success).toBe(false);
  });
});

describe("changePasswordSchema", () => {
  it("accepts when new password is strong and matches confirm", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "CurrentP@ss1",
      newPassword: "NewStr0ng!",
      confirmPassword: "NewStr0ng!",
    });
    expect(result.success).toBe(true);
  });

  it("rejects weak newPassword with error at path ['newPassword']", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "CurrentP@ss1",
      newPassword: "weak",
      confirmPassword: "weak",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const pathIssues = result.error.issues.filter(
        (i) => i.path?.[0] === "newPassword"
      );
      expect(pathIssues.length).toBeGreaterThan(0);
    }
  });

  it("rejects mismatched passwords with error at path ['confirmPassword']", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "CurrentP@ss1",
      newPassword: "NewStr0ng!",
      confirmPassword: "Different!",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const pathIssues = result.error.issues.filter(
        (i) => i.path?.[0] === "confirmPassword"
      );
      expect(pathIssues.length).toBeGreaterThan(0);
    }
  });
});
