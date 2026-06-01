import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { UserList } from "../UserList";
import type { User } from "@/lib/usuarios/types";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

const mockUsers: User[] = [
  {
    id: 1,
    username: "director1",
    email: "director@test.com",
    rol: "director",
    first_name: "Carlos",
    last_name: "García",
    full_name: "Carlos García",
    display_name: "Carlos García",
    rol_display: "Director",
  },
  {
    id: 2,
    username: "operador1",
    email: "operador@test.com",
    rol: "operador",
    first_name: "Ana",
    last_name: "López",
    full_name: "Ana López",
    display_name: "Ana López",
    rol_display: "Operador",
  },
  {
    id: 3,
    username: "tecnico1",
    email: "tecnico@test.com",
    rol: "tecnico",
    first_name: "",
    last_name: "",
    full_name: "tecnico1",
    display_name: "tecnico1",
    rol_display: "Técnico",
  },
];

const defaultProps = {
  users: mockUsers,
  currentUserId: 1,
  loading: false,
  error: null as string | null,
  onDelete: vi.fn(),
  onRetry: vi.fn(),
  directorCount: 1,
};

describe("UserList", () => {
  it("renders all column headers including ID and Estado", () => {
    render(<UserList {...defaultProps} />);

    expect(screen.getByText("ID")).toBeInTheDocument();
    expect(screen.getByText("Usuario")).toBeInTheDocument();
    expect(screen.getByText("Nombre")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
    expect(screen.getByText("Rol")).toBeInTheDocument();
    expect(screen.getByText("Estado")).toBeInTheDocument();
    expect(screen.getByText("Acciones")).toBeInTheDocument();
  });

  it("renders user data rows with username and display_name", () => {
    render(<UserList {...defaultProps} />);

    // Username column
    expect(screen.getByText("director1")).toBeInTheDocument();
    expect(screen.getByText("operador1")).toBeInTheDocument();
    // tecnico1 appears in both Username and Nombre columns (display_name falls back to username)
    expect(screen.getAllByText("tecnico1")).toHaveLength(2);

    // Display name (Nombre) column
    expect(screen.getByText("Carlos García")).toBeInTheDocument();
    expect(screen.getByText("Ana López")).toBeInTheDocument();

    // Rol badges
    expect(screen.getByText("Director")).toBeInTheDocument();
    expect(screen.getByText("Operador")).toBeInTheDocument();
  });

  it("shows user IDs in the table", () => {
    render(<UserList {...defaultProps} />);

    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("shows Estado badge as Activo", () => {
    render(<UserList {...defaultProps} />);

    const activoBadges = screen.getAllByText("Activo");
    expect(activoBadges.length).toBeGreaterThanOrEqual(1);
  });

  it("renders empty state when no users", () => {
    render(<UserList {...defaultProps} users={[]} />);

    expect(
      screen.getByText("No hay usuarios registrados")
    ).toBeInTheDocument();
  });

  it("shows loading skeleton via data-testid", () => {
    render(<UserList {...defaultProps} loading={true} />);

    expect(screen.getByTestId("loading-skeleton")).toBeInTheDocument();
  });

  it("does not render empty state when loading", () => {
    render(<UserList {...defaultProps} users={[]} loading={true} />);

    expect(
      screen.queryByText("No hay usuarios registrados")
    ).not.toBeInTheDocument();
  });

  it("renders error message and retry button on error", () => {
    render(
      <UserList {...defaultProps} error="Error al cargar usuarios" />
    );

    expect(screen.getByText("Error al cargar usuarios")).toBeInTheDocument();
    expect(screen.getByText("Reintentar")).toBeInTheDocument();
  });

  it("calls onRetry when retry button is clicked", () => {
    const onRetry = vi.fn();
    render(
      <UserList
        {...defaultProps}
        error="Error"
        onRetry={onRetry}
      />
    );

    fireEvent.click(screen.getByText("Reintentar"));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("disables delete button for current user", () => {
    render(<UserList {...defaultProps} currentUserId={1} />);

    const deleteButtons = screen.getAllByRole("button", { name: /eliminar/i });
    expect(deleteButtons[0]).toBeDisabled();
  });

  it("enables delete button for other users", () => {
    render(<UserList {...defaultProps} currentUserId={1} />);

    const deleteButtons = screen.getAllByRole("button", { name: /eliminar/i });
    expect(deleteButtons[1]).not.toBeDisabled();
  });

  it("disables delete button for last DIRECTOR", () => {
    render(<UserList {...defaultProps} directorCount={1} />);

    const deleteButtons = screen.getAllByRole("button", { name: /eliminar/i });
    expect(deleteButtons[0]).toBeDisabled();
  });

  it("enables delete for director when multiple directors exist", () => {
    const usersWithTwoDirectors = [
      ...mockUsers,
      {
        id: 4,
        username: "director2",
        email: "director2@test.com",
        rol: "director" as const,
        first_name: "María",
        last_name: "Pérez",
        full_name: "María Pérez",
        display_name: "María Pérez",
        rol_display: "Director",
      },
    ];
    render(
      <UserList
        {...defaultProps}
        users={usersWithTwoDirectors}
        directorCount={2}
        currentUserId={1}
      />
    );

    const deleteButtons = screen.getAllByRole("button", { name: /eliminar/i });
    expect(deleteButtons[1]).not.toBeDisabled();
  });

  it("calls onDelete when delete button is clicked", () => {
    const onDelete = vi.fn();
    render(<UserList {...defaultProps} onDelete={onDelete} />);

    const deleteButtons = screen.getAllByRole("button", { name: /eliminar/i });
    fireEvent.click(deleteButtons[1]);
    expect(onDelete).toHaveBeenCalledWith(mockUsers[1]);
  });

  it("uses data-testid on delete buttons", () => {
    render(<UserList {...defaultProps} />);

    expect(screen.getByTestId("delete-user-1")).toBeInTheDocument();
    expect(screen.getByTestId("delete-user-2")).toBeInTheDocument();
  });

  describe("UserList — mobile cards", () => {
    function setMobileViewport() {
      vi.stubGlobal(
        "matchMedia",
        vi.fn().mockImplementation((query: string) => ({
          matches: query === "(max-width: 767px)",
          media: query,
          onchange: null,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          addListener: vi.fn(),
          removeListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      );
    }

    it("renders mobile card grid when viewport < 768px", () => {
      setMobileViewport();

      render(<UserList {...defaultProps} />);

      expect(screen.getByTestId("userlist-table-mobile")).toBeInTheDocument();
      expect(screen.getByText("director1")).toBeInTheDocument();
      expect(screen.getByText("operador1")).toBeInTheDocument();
      expect(screen.getByText("Carlos García")).toBeInTheDocument();
    });

    it("shows skeleton cards when loading on mobile", () => {
      setMobileViewport();

      const { container } = render(
        <UserList {...defaultProps} users={[]} loading={true} />,
      );

      const mobileContainer = screen.getByTestId("userlist-table-mobile");
      expect(mobileContainer).toBeInTheDocument();

      const skeletons = mobileContainer.querySelectorAll(".skeleton");
      expect(skeletons.length).toBeGreaterThanOrEqual(1);
    });

    it("shows empty state on mobile when no users", () => {
      setMobileViewport();

      render(<UserList {...defaultProps} users={[]} />);

      expect(
        screen.getByText("No hay usuarios registrados"),
      ).toBeInTheDocument();
    });
  });
});
