import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { EconomicoSelect } from "../EconomicoSelect";
import type { EconomicoUser } from "@/lib/piezas/types";

const TOKEN = "test-token";

const mockEconomicos: EconomicoUser[] = [
  { id: 1, username: "eco1", first_name: "Juan", last_name: "Pérez" },
  { id: 2, username: "eco2", first_name: "Ana", last_name: "García" },
  { id: 3, username: "eco3", first_name: "Carlos", last_name: "López" },
];

describe("EconomicoSelect", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders loading state while fetching", () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockReturnValue(
      new Promise(() => {}),
    );

    render(
      <EconomicoSelect
        token={TOKEN}
        value=""
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText("Cargando económicos...")).toBeInTheDocument();
  });

  it("renders select with fetched económicos", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockEconomicos),
    });

    render(
      <EconomicoSelect
        token={TOKEN}
        value=""
        onChange={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Seleccione un económico")).toBeInTheDocument();
    });

    expect(screen.getByText("eco1 (Juan Pérez)")).toBeInTheDocument();
    expect(screen.getByText("eco2 (Ana García)")).toBeInTheDocument();
    expect(screen.getByText("eco3 (Carlos López)")).toBeInTheDocument();
  });

  it("shows empty state when no económicos available", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    });

    render(
      <EconomicoSelect
        token={TOKEN}
        value=""
        onChange={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByText("No hay económicos disponibles"),
      ).toBeInTheDocument();
    });
  });

  it("calls onChange when user selects an option", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockEconomicos),
    });

    const onChange = vi.fn();
    render(
      <EconomicoSelect
        token={TOKEN}
        value=""
        onChange={onChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Seleccione un económico")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "2" },
    });

    expect(onChange).toHaveBeenCalledWith("2");
  });

  it("can be disabled", () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockReturnValue(
      new Promise(() => {}),
    );

    render(
      <EconomicoSelect
        token={TOKEN}
        value=""
        onChange={vi.fn()}
        disabled={true}
      />,
    );

    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("shows selected value from prop", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockEconomicos),
    });

    render(
      <EconomicoSelect
        token={TOKEN}
        value="2"
        onChange={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(
        (screen.getByRole("combobox") as HTMLSelectElement).value,
      ).toBe("2");
    });
  });
});
