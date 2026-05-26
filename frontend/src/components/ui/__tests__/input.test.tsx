import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Input } from "../input";
import { User } from "lucide-react";

describe("Input", () => {
  it("renders with label and placeholder", () => {
    render(<Input label="Usuario" placeholder="usuario" />);
    expect(screen.getByLabelText("Usuario")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("usuario")).toBeInTheDocument();
  });

  it("applies default variant classes", () => {
    const { container } = render(<Input label="Test" />);
    const input = container.querySelector("input");
    expect(input).toBeTruthy();
    // default variant has rounded-lg
    expect(input!.className).toContain("rounded-lg");
  });

  it("applies premium variant classes", () => {
    const { container } = render(<Input label="Test" variant="premium" />);
    const input = container.querySelector("input");
    expect(input).toBeTruthy();
    // premium variant has rounded-xl
    expect(input!.className).toContain("rounded-xl");
    expect(input!.className).toContain("backdrop-blur-xl");
  });

  it("displays error message", () => {
    render(<Input label="Usuario" error="Campo requerido" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Campo requerido");
  });

  it("generates id from label", () => {
    render(<Input label="Nombre Completo" />);
    expect(screen.getByLabelText("Nombre Completo")).toHaveAttribute(
      "id",
      "input-nombre-completo"
    );
  });

  it("accepts a custom id", () => {
    render(<Input label="Usuario" id="custom-id" />);
    expect(screen.getByLabelText("Usuario")).toHaveAttribute("id", "custom-id");
  });

  it("disables the input when disabled prop is set", () => {
    render(<Input label="Usuario" disabled />);
    expect(screen.getByLabelText("Usuario")).toBeDisabled();
  });

  it("shows premium label color when variant is premium", () => {
    render(<Input label="Premium" variant="premium" />);
    expect(screen.getByText("Premium")).toHaveClass("text-text-muted");
  });

  it("applies pr-10 when leftIcon is present without rightIcon", () => {
    const { container } = render(
      <Input label="Usuario" leftIcon={<User className="h-4 w-4" />} />
    );
    const input = container.querySelector("input");
    expect(input).toBeTruthy();
    expect(input!.className).toContain("pl-10");
    expect(input!.className).toContain("pr-10");
  });
});
