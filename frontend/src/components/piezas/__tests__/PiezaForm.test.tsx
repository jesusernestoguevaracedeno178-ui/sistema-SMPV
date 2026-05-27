import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { PiezaForm } from "../PiezaForm";

const TOKEN = "test-token";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve([
      { id: 1, username: "eco1", first_name: "Juan", last_name: "Pérez" },
    ]),
  }));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PiezaForm — create mode", () => {
  it("renders all form fields for create mode", () => {
    render(
      <PiezaForm
        onSubmit={vi.fn()}
        mode="create"
        token={TOKEN}
      />,
    );

    expect(screen.getByText("Registrar Nueva Pieza")).toBeInTheDocument();
    expect(screen.getByText("Código *")).toBeInTheDocument();
    expect(screen.getByText("Cantidad Disponible *")).toBeInTheDocument();
    expect(screen.getByText("Económico Asignado *")).toBeInTheDocument();
    expect(screen.getByText("Descripción")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Registrar Pieza/i }),
    ).toBeInTheDocument();
  });

  it("calls onSubmit with form data when submitted", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <PiezaForm
        onSubmit={onSubmit}
        mode="create"
        token={TOKEN}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Seleccione un económico")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Código/i), {
      target: { value: "PZ-001" },
    });
    fireEvent.change(screen.getByLabelText(/Cantidad/i), {
      target: { value: "15" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "1" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Registrar Pieza/i }),
    );

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        codigo: "PZ-001",
        descripcion: undefined,
        cantidad_disponible: 15,
        economico: 1,
      });
    });
  });

  it("shows validation error when cantidad_disponible is empty", async () => {
    render(
      <PiezaForm
        onSubmit={vi.fn()}
        mode="create"
        token={TOKEN}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Registrar Pieza/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(
          "La cantidad disponible debe ser un número válido mayor o igual a 0",
        ),
      ).toBeInTheDocument();
    });
  });

  it("shows submit button as disabled when loading", () => {
    render(
      <PiezaForm
        onSubmit={vi.fn()}
        mode="create"
        token={TOKEN}
        loading={true}
      />,
    );

    expect(
      screen.getByRole("button", { name: /Registrando/i }),
    ).toBeDisabled();
  });
});

describe("PiezaForm — edit mode", () => {
  it("pre-fills form with initial data", async () => {
    render(
      <PiezaForm
        onSubmit={vi.fn()}
        mode="edit"
        token={TOKEN}
        initialData={{
          codigo: "PZ-001",
          descripcion: "Filtro de aceite",
          cantidad_disponible: 15,
          economico: 1,
        }}
      />,
    );

    await waitFor(() => {
      const codigoInput = screen.getByLabelText(/Código/i) as HTMLInputElement;
      expect(codigoInput.value).toBe("PZ-001");
    });

    const descTextarea = screen.getByPlaceholderText(
      /Descripción de la pieza/i,
    ) as HTMLTextAreaElement;
    expect(descTextarea.value).toBe("Filtro de aceite");
  });

  it("shows edit-specific title and button text", () => {
    render(
      <PiezaForm
        onSubmit={vi.fn()}
        mode="edit"
        token={TOKEN}
      />,
    );

    expect(screen.getByText("Editar Pieza")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Guardar Cambios/i }),
    ).toBeInTheDocument();
  });

  it("shows server error message when onSubmit throws", async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new Error("Error del servidor"),
    );

    render(
      <PiezaForm
        onSubmit={onSubmit}
        mode="edit"
        token={TOKEN}
        initialData={{
          codigo: "PZ-001",
          cantidad_disponible: 10,
          economico: 1,
        }}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Guardar Cambios/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Guardar Cambios/i }),
    );

    await waitFor(() => {
      expect(screen.getByText("Error del servidor")).toBeInTheDocument();
    });
  });

  it("shows success message after successful submit", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <PiezaForm
        onSubmit={onSubmit}
        mode="edit"
        token={TOKEN}
        initialData={{
          codigo: "PZ-001",
          cantidad_disponible: 10,
          economico: 1,
        }}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Guardar Cambios/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Guardar Cambios/i }),
    );

    await waitFor(() => {
      expect(screen.getByText("Pieza guardada correctamente.")).toBeInTheDocument();
    });
  });
});
