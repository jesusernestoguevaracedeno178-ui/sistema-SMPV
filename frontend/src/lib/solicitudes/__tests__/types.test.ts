import { describe, it, expect } from "vitest";
import { ESTADO_COLORS, ESTADO_LABELS } from "../types";

describe("ESTADO_COLORS", () => {
  it("has entries for all four estados", () => {
    expect(Object.keys(ESTADO_COLORS)).toHaveLength(4);
  });

  it("maps pendiente to yellow variant", () => {
    expect(ESTADO_COLORS.pendiente).toContain("yellow");
  });

  it("maps aprobada to green variant", () => {
    expect(ESTADO_COLORS.aprobada).toContain("green");
  });

  it("maps rechazada to red variant", () => {
    expect(ESTADO_COLORS.rechazada).toContain("red");
  });

  it("maps completada to blue variant", () => {
    expect(ESTADO_COLORS.completada).toContain("blue");
  });
});

describe("ESTADO_LABELS", () => {
  it("has entries for all four estados", () => {
    expect(Object.keys(ESTADO_LABELS)).toHaveLength(4);
  });

  it("has human-readable Spanish labels", () => {
    expect(ESTADO_LABELS.pendiente).toBe("Pendiente");
    expect(ESTADO_LABELS.aprobada).toBe("Aprobada");
    expect(ESTADO_LABELS.rechazada).toBe("Rechazada");
    expect(ESTADO_LABELS.completada).toBe("Completada");
  });
});
