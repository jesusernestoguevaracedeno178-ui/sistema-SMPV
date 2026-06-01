import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NuevoInformePage from "../page";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

function renderPage(ui: React.ReactElement) {
  return render(<FleetStatusProvider>{ui}</FleetStatusProvider>);
}

// Mock de next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/flota/mantenimientos/nuevo",
  useRouter: () => ({ push: mockPush, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock de useAuth
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

/** Helper: construye un item de alerta API para el dropdown de alertas pendientes */
function buildAlertaApiItem(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    vehiculo: { id: 1, matricula: "AA001AA", modelo: "Hilux" },
    tipo_alerta: "mantenimiento",
    tipo_alerta_display: "Mantenimiento",
    estado: "pendiente",
    estado_display: "Pendiente",
    fecha_programada: "2026-06-01T00:00:00Z",
    detalle: "Cambio de aceite programado",
    fecha_creacion: "2026-05-24T10:00:00Z",
    ...overrides,
  };
}

function buildPiezaApiItem(
  overrides: Partial<Record<string, unknown>> = {},
) {
  return {
    id: 1,
    codigo: "PZ-001",
    descripcion: "Filtro de Aceite",
    cantidad_disponible: 15,
    economico_id: 3,
    economico_nombre: "Juan Perez",
    created_at: "2026-05-24T12:00:00Z",
    ...overrides,
  };
}

function buildPiezaApiResponse(results: Record<string, unknown>[] = []) {
  return {
    count: results.length,
    next: null,
    previous: null,
    results,
  };
}

function buildAlertaApiResponse(results: Record<string, unknown>[] = []) {
  return {
    count: results.length,
    next: null,
    previous: null,
    results,
  };
}

describe("NuevoInformePage", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: {
        id: 1,
        rol: "tecnico",
        full_name: "Carlos García",
        username: "tecnico1",
        email: "tecnico@test.com",
        first_name: "Carlos",
        last_name: "García",
        rol_display: "Técnico",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    // Default fetch: devuelve respuesta de notificación vacía para fetchNotifications del Shell
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: [], unread_count: 0 }),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the page title 'Nuevo Informe de Mantenimiento'", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildAlertaApiResponse()),
    });

    renderPage(<NuevoInformePage />);

    await waitFor(() => {
      expect(
        screen.getByText("Nuevo Informe de Mantenimiento"),
      ).toBeInTheDocument();
    });
  });

  it("renders form fields: select, date input, textarea, submit button", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildAlertaApiResponse()),
    });

    renderPage(<NuevoInformePage />);

    await waitFor(() => {
      expect(screen.getByLabelText("Alerta Preventiva")).toBeInTheDocument();
      expect(
        screen.getByLabelText("Fecha de Mantenimiento"),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Observaciones")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /crear informe/i }),
      ).toBeInTheDocument();
    });
  });

  it("loads pendiente alertas into the select dropdown", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildAlertaApiResponse([
            buildAlertaApiItem({
              id: 5,
              vehiculo: { id: 2, matricula: "BB222BB", modelo: "Ranger" },
              detalle: "Revisión de frenos",
            }),
            buildAlertaApiItem({
              id: 8,
              vehiculo: { id: 3, matricula: "CC333CC", modelo: "Gol" },
              tipo_alerta: "revision",
              tipo_alerta_display: "Revisión",
              detalle: "Cambio de aceite",
            }),
          ]),
        ),
    });

    renderPage(<NuevoInformePage />);

    await waitFor(() => {
      expect(
        screen.getByText("BB222BB — Ranger (Revisión de frenos)"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("CC333CC — Gol (Cambio de aceite)"),
      ).toBeInTheDocument();
    });
  });

  it("shows an error banner when alerta fetch fails", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Error al cargar alertas"),
    );

    renderPage(<NuevoInformePage />);

    await waitFor(() => {
      expect(screen.getByText("Error al cargar alertas")).toBeInTheDocument();
    });
  });

  it("submits the form and redirects on success", async () => {
    const mockFetch = vi
      .fn()
      // Fetch de notificación del Shell
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ results: [], unread_count: 0 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve(
            buildAlertaApiResponse([buildAlertaApiItem({ id: 5 })]),
          ),
      })
      // Fetch de piezas (loadPiezas se dispara en paralelo con loadAlertas)
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(buildPiezaApiResponse()),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            id: 10,
            alerta_preventiva: 5,
            observaciones: "Trabajo completado",
            fecha_mantenimiento: "2026-06-20",
            fecha_creacion: "2026-05-25T12:00:00Z",
            tecnico: { id: 1, username: "tecnico1" },
          }),
      });

    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<NuevoInformePage />);

    // Wait for alertas to load
    await waitFor(() => {
      expect(
        screen.getByText("AA001AA — Hilux (Cambio de aceite programado)"),
      ).toBeInTheDocument();
    });

    // Fill form
    const select = screen.getByLabelText("Alerta Preventiva");
    fireEvent.change(select, { target: { value: "5" } });

    const dateInput = screen.getByLabelText("Fecha de Mantenimiento");
    fireEvent.change(dateInput, { target: { value: "2026-06-20" } });

    const textarea = screen.getByLabelText("Observaciones");
    fireEvent.change(textarea, {
      target: { value: "Trabajo completado" },
    });

    // Submit
    fireEvent.click(screen.getByRole("button", { name: /crear informe/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/flota/mantenimientos");
    });
  });

  it("shows error banner on submission failure", async () => {
    const mockFetch = vi
      .fn()
      // Fetch de notificación del Shell
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ results: [], unread_count: 0 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve(
            buildAlertaApiResponse([buildAlertaApiItem({ id: 5 })]),
          ),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(buildPiezaApiResponse()),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () =>
          Promise.resolve({
            detail: "La alerta debe estar en estado pendiente",
          }),
      });

    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<NuevoInformePage />);

    // Wait for alertas to load
    await waitFor(() => {
      expect(
        screen.getByText("AA001AA — Hilux (Cambio de aceite programado)"),
      ).toBeInTheDocument();
    });

    // Fill and submit
    fireEvent.change(screen.getByLabelText("Alerta Preventiva"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Fecha de Mantenimiento"), {
      target: { value: "2026-06-20" },
    });
    fireEvent.click(screen.getByRole("button", { name: /crear informe/i }));

    await waitFor(() => {
      expect(
        screen.getByText("La alerta debe estar en estado pendiente"),
      ).toBeInTheDocument();
    });
  });

  it("disables submit button while submitting", async () => {
    // Crear un fetch que nunca resuelve para mantener loading=true
    const mockFetch = vi
      .fn()
      // Fetch de notificación del Shell
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ results: [], unread_count: 0 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve(
            buildAlertaApiResponse([buildAlertaApiItem({ id: 5 })]),
          ),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(buildPiezaApiResponse()),
      })
      .mockReturnValueOnce(new Promise(() => {})); // nunca resuelve

    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<NuevoInformePage />);

    await waitFor(() => {
      expect(
        screen.getByText("AA001AA — Hilux (Cambio de aceite programado)"),
      ).toBeInTheDocument();
    });

    // Fill form
    fireEvent.change(screen.getByLabelText("Alerta Preventiva"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Fecha de Mantenimiento"), {
      target: { value: "2026-06-20" },
    });

    // Submit
    fireEvent.click(screen.getByRole("button", { name: /crear informe/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /creando/i }),
      ).toBeDisabled();
    });
  });

  describe("Solicitud de Extracción", () => {
    it("renders the solicitud section heading", async () => {
      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(buildAlertaApiResponse()),
      });

      renderPage(<NuevoInformePage />);

      await waitFor(() => {
        expect(
          screen.getByText("Solicitud de Extracción"),
        ).toBeInTheDocument();
      });
    });

    it("loads piezas into the pieza selector dropdown", async () => {
      const mockFetch = vi
        .fn()
        // Fetch de notificación del Shell
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ results: [], unread_count: 0 }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve(
              buildAlertaApiResponse([buildAlertaApiItem({ id: 5 })]),
            ),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve(
              buildPiezaApiResponse([
                buildPiezaApiItem({
                  id: 1,
                  codigo: "PZ-001",
                  descripcion: "Filtro de Aceite",
                  cantidad_disponible: 15,
                }),
                buildPiezaApiItem({
                  id: 2,
                  codigo: "PZ-002",
                  descripcion: "Pastillas de Freno",
                  cantidad_disponible: 8,
                }),
              ]),
            ),
        });

      (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

      renderPage(<NuevoInformePage />);

      await waitFor(() => {
        expect(
          screen.getByText("PZ-001 — Filtro de Aceite (disp: 15)"),
        ).toBeInTheDocument();
        expect(
          screen.getByText("PZ-002 — Pastillas de Freno (disp: 8)"),
        ).toBeInTheDocument();
      });
    });

    it("adds a pieza to the list when clicking Agregar", async () => {
      const mockFetch = vi
        .fn()
        // Fetch de notificación del Shell
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ results: [], unread_count: 0 }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve(
              buildAlertaApiResponse([buildAlertaApiItem({ id: 5 })]),
            ),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve(
              buildPiezaApiResponse([
                buildPiezaApiItem({
                  id: 1,
                  codigo: "PZ-001",
                  descripcion: "Filtro de Aceite",
                  cantidad_disponible: 15,
                }),
              ]),
            ),
        });

      (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

      renderPage(<NuevoInformePage />);

      // Wait for both alertas and piezas to load
      await waitFor(() => {
        expect(
          screen.getByText("PZ-001 — Filtro de Aceite (disp: 15)"),
        ).toBeInTheDocument();
      });

      // Select the pieza
      const piezaSelect = screen.getByLabelText("Pieza");
      fireEvent.change(piezaSelect, { target: { value: "1" } });

      // Enter quantity
      const cantidadInput = screen.getByLabelText("Cantidad solicitada");
      fireEvent.change(cantidadInput, { target: { value: "3" } });

      // Click Agregar
      fireEvent.click(screen.getByRole("button", { name: /agregar/i }));

      await waitFor(() => {
        expect(screen.getByText("Filtro de Aceite")).toBeInTheDocument();
        expect(screen.getByText("Cant: 3")).toBeInTheDocument();
      });
    });

    it("removes a pieza from the list when clicking Quitar", async () => {
      const mockFetch = vi
        .fn()
        // Fetch de notificación del Shell
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ results: [], unread_count: 0 }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve(
              buildAlertaApiResponse([buildAlertaApiItem({ id: 5 })]),
            ),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve(
              buildPiezaApiResponse([
                buildPiezaApiItem({
                  id: 1,
                  codigo: "PZ-001",
                  descripcion: "Filtro de Aceite",
                  cantidad_disponible: 15,
                }),
              ]),
            ),
        });

      (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

      renderPage(<NuevoInformePage />);

      // Wait for piezas to load
      await waitFor(() => {
        expect(
          screen.getByText("PZ-001 — Filtro de Aceite (disp: 15)"),
        ).toBeInTheDocument();
      });

      // Add the pieza
      fireEvent.change(screen.getByLabelText("Pieza"), {
        target: { value: "1" },
      });
      fireEvent.change(screen.getByLabelText("Cantidad solicitada"), {
        target: { value: "3" },
      });
      fireEvent.click(screen.getByRole("button", { name: /agregar/i }));

      await waitFor(() => {
        expect(screen.getByText("Filtro de Aceite")).toBeInTheDocument();
      });

      // Click Quitar
      fireEvent.click(screen.getByRole("button", { name: /quitar/i }));

      await waitFor(() => {
        expect(
          screen.queryByText("Filtro de Aceite"),
        ).not.toBeInTheDocument();
      });
    });

    it("includes solicitud_extraccion in the POST payload on submit", async () => {
      const mockFetch = vi
        .fn()
        // Fetch de notificación del Shell
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ results: [], unread_count: 0 }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve(
              buildAlertaApiResponse([buildAlertaApiItem({ id: 5 })]),
            ),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve(
              buildPiezaApiResponse([
                buildPiezaApiItem({
                  id: 1,
                  codigo: "PZ-001",
                  descripcion: "Filtro de Aceite",
                  cantidad_disponible: 15,
                }),
              ]),
            ),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 201,
          json: () =>
            Promise.resolve({
              id: 10,
              alerta_preventiva: 5,
              observaciones: "Trabajo completado",
              fecha_mantenimiento: "2026-06-20",
              fecha_creacion: "2026-05-25T12:00:00Z",
              tecnico: { id: 1, username: "tecnico1" },
            }),
        });

      (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

      renderPage(<NuevoInformePage />);

      // Wait for piezas to load
      await waitFor(() => {
        expect(
          screen.getByText("PZ-001 — Filtro de Aceite (disp: 15)"),
        ).toBeInTheDocument();
      });

      // Fill form
      fireEvent.change(screen.getByLabelText("Alerta Preventiva"), {
        target: { value: "5" },
      });
      fireEvent.change(screen.getByLabelText("Fecha de Mantenimiento"), {
        target: { value: "2026-06-20" },
      });
      fireEvent.change(screen.getByLabelText("Observaciones"), {
        target: { value: "Trabajo completado" },
      });

      // Add solicitud pieza
      fireEvent.change(screen.getByLabelText("Pieza"), {
        target: { value: "1" },
      });
      fireEvent.change(screen.getByLabelText("Cantidad solicitada"), {
        target: { value: "3" },
      });
      fireEvent.click(screen.getByRole("button", { name: /agregar/i }));

      await waitFor(() => {
        expect(screen.getByText("Filtro de Aceite")).toBeInTheDocument();
      });

      // Submit
      fireEvent.click(screen.getByRole("button", { name: /crear informe/i }));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalled();
      });

      // Verificar que el POST body incluyó solicitud_extraccion
      const createCall = mockFetch.mock.calls.find(
        (call: unknown[]) =>
          typeof call[0] === "string" && call[0].includes("/api/alertas/5/informe/"),
      );
      const body = JSON.parse(
        (createCall as [string, RequestInit])[1].body as string,
      );
      expect(body.solicitud_extraccion).toBeDefined();
      expect(body.solicitud_extraccion.piezas).toHaveLength(1);
      expect(body.solicitud_extraccion.piezas[0]).toEqual({
        pieza_id: 1,
        cantidad_solicitada: 3,
      });
    });
  });
});
