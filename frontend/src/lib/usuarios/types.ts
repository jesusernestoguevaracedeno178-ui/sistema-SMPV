export interface User {
  id: number;
  username: string;
  email: string;
  rol: "operador" | "tecnico" | "director" | "economico";
  first_name: string;
  last_name: string;
  full_name: string;
  display_name: string;
  rol_display: string;
}

export interface CreateUserPayload {
  username: string;
  email: string;
  password: string;
  rol: string;
}

export interface AssignedCounts {
  vehiculos: number;
  informes: number;
  piezas: number;
  aprobaciones: number;
}

export interface UserOption {
  id: number;
  username: string;
  display_name: string;
}
