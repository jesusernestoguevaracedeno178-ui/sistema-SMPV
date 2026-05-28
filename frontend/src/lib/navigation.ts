import type { NavItem } from "@/components/dashboard/sidebar";

export const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/flota/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/flota/mantenimientos" },
  { label: "Reportes de averías", icon: "AlertTriangle", href: "/flota/reportes-averias" },
  { label: "Alertas preventivas", icon: "Bell", href: "/flota/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/flota/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/flota/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/flota/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/flota/reportes" },
  { label: "Configuración", icon: "Settings", href: "/flota/configuracion" },
];
