"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import { createVehiculo } from "@/lib/vehiculos/api";
import type { VehicleStatus, VehicleType } from "@/lib/vehiculos/types";
import { Shell } from "@/components/dashboard/shell";
import { canManage } from "@/components/auth/route-guard";
import type { NavItem } from "@/components/dashboard/sidebar";

interface UserItem {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  rol: string;
}

const VEHICLE_TYPES: { value: VehicleType | ""; label: string }[] = [
  { value: "", label: "Seleccione un tipo" },
  { value: "sedan", label: "Sedán" },
  { value: "suv", label: "SUV" },
  { value: "camioneta", label: "Camioneta" },
  { value: "pickup", label: "Pickup" },
  { value: "furgoneta", label: "Furgoneta" },
];

const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  {
    label: "Reportes de averías",
    icon: "AlertTriangle",
    href: "/reportes-averias",
  },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
];

export default function NuevoVehiculoPage() {
  const { user, tokens } = useAuth();
  const router = useRouter();

  // Check if user has permission to create vehicles
  const canCreate = canManage(user?.rol ?? "", ["operador", "director"]);

  const [formData, setFormData] = useState({
    matricula: "",
    modelo: "",
    brand: "",
    year: "",
    type: "" as VehicleType | "",
        estado: "activo" as VehicleStatus,
    kilometraje_actual: "",
    fuelConsumption: "",
    operador: "",
  });

  const [operadores, setOperadores] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Fetch operadores with rol=operador
  const fetchOperadores = async () => {
    if (!tokens?.access) return;
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/users/`, {
        headers: {
          Authorization: `Bearer ${tokens.access}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Error al cargar operadores");
      }

      const data = await response.json();
      const results = data.results ?? data ?? [];
      const operadoresData = (Array.isArray(results) ? results : []).filter(
        (u: UserItem) => u.rol === "operador",
      );
      setOperadores(operadoresData);
    } catch (err) {
      console.error("Error fetching operadores:", err);
      setError("Error al cargar la lista de operadores");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const vehiculoData = {
        matricula: formData.matricula.trim(),
        modelo: formData.modelo.trim(),
        brand: formData.brand.trim() || undefined,
        year: formData.year ? parseInt(formData.year) : null,
        type: formData.type || undefined,
        estado: formData.estado as VehicleStatus,
        kilometraje_actual: formData.kilometraje_actual
          ? parseInt(formData.kilometraje_actual)
          : undefined,
        fuelConsumption: formData.fuelConsumption
          ? parseFloat(formData.fuelConsumption)
          : undefined,
        operador: parseInt(formData.operador),
      };

      await createVehiculo(vehiculoData, tokens?.access ?? "");

      setSuccess(true);
      setFormData({
        matricula: "",
        modelo: "",
        brand: "",
        year: "",
        type: "",
    estado: "activo" as VehicleStatus,
        kilometraje_actual: "",
        fuelConsumption: "",
        operador: "",
      });

      setTimeout(() => {
        router.push("/vehiculos");
      }, 2000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error al crear el vehículo";
      const detail = err && typeof err === "object" && "response" in err 
        ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail 
        : undefined;
      setError(detail || message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch operadores when component mounts
  useEffect(() => {
    if (user && tokens) {
      fetchOperadores();
    }
  }, [user, tokens]);

  if (!canCreate) {
    router.push("/vehiculos");
    return null;
  }

  return (
    <Shell
      navItems={navItems}
      activeItem="/vehiculos"
      userRol={user?.rol}
    >
      <div className="min-h-[calc(100vh-4rem)] pb-8">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text-primary">Registrar Nuevo Vehículo</h1>
          <p className="text-sm text-text-muted mt-1">
            Complete el formulario para registrar un nuevo vehículo en el sistema
          </p>
        </div>

        {success && (
          <div className="mb-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20">
            <div className="flex items-center gap-3">
              <span className="w-5 h-5 text-green-400 flex-shrink-0">✓</span>
              <p className="text-sm text-green-200">
                Vehículo registrado correctamente. Redirigiendo a la lista de vehículos...
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-bg-elevated border border-border">
            <div className="flex items-center gap-3">
              <span className="w-5 h-5 text-rose-400 flex-shrink-0">⚠</span>
              <p className="text-sm text-rose-200">{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Matrícula *
              </label>
              <Input
                id="matricula"
                label=""
                placeholder="Ej: ABC123"
                value={formData.matricula}
                onChange={(e) => setFormData({ ...formData, matricula: e.target.value })}
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Marca
              </label>
              <Input
                id="brand"
                label=""
                placeholder="Ej: Toyota"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Modelo
              </label>
              <Input
                id="modelo"
                label=""
                placeholder="Ej: Hilux"
                value={formData.modelo}
                onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Año
              </label>
              <Input
                id="year"
                label=""
                type="number"
                min="1900"
                max="2099"
                placeholder="Ej: 2024"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Tipo
              </label>
              <Select
                id="type"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as VehicleType })}
                disabled={loading}
              >
                {VEHICLE_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Estado *
              </label>
              <Select
                id="estado"
                value={formData.estado}
                onChange={(e) => setFormData({ ...formData, estado: e.target.value as VehicleStatus })}
                required
                disabled={loading}
              >
                <option value="activo">Activo</option>
                <option value="en_taller">En Taller</option>
                <option value="fuera_de_servicio">Fuera de Servicio</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Kilometraje Actual
              </label>
              <Input
                id="kilometraje_actual"
                label=""
                type="number"
                min="0"
                placeholder="Ej: 15000"
                value={formData.kilometraje_actual}
                onChange={(e) => setFormData({ ...formData, kilometraje_actual: e.target.value })}
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Consumo Combustible (L/100km)
              </label>
              <Input
                id="fuelConsumption"
                label=""
                type="number"
                min="0"
                step="0.1"
                placeholder="Ej: 12.5"
                value={formData.fuelConsumption}
                onChange={(e) => setFormData({ ...formData, fuelConsumption: e.target.value })}
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Operador Asignado *
              </label>
              <Select
                id="operador"
                value={formData.operador}
                onChange={(e) => setFormData({ ...formData, operador: e.target.value })}
                required
                disabled={loading || operadores.length === 0}
              >
                <option value="">Seleccione un operador</option>
                {operadores.map((operador) => (
                  <option key={operador.id} value={operador.id}>
                    {operador.username} ({operador.first_name} {operador.last_name})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <Button
              type="submit"
              variant="gradient"
              disabled={loading}
              className="w-full lg:w-auto"
            >
              {loading ? "Registrando..." : "Registrar Vehículo"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push("/vehiculos")}
              className="w-full lg:w-auto"
            >
              Cancelar
            </Button>
          </div>
        </form>
      </div>
    </div>
    </Shell>
  );
}
