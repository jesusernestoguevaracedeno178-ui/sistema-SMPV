import { describe, it, expect } from "vitest";
import { loginSchema } from "../schema";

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
