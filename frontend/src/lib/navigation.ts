import type { NavItem } from "@/components/dashboard/sidebar";

/**
 * Which roles can see each nav item.
 * Items not listed here are visible to all roles.
 */
export const NAV_ACCESS_CONFIG: Record<string, string[]> = {
  "/flota/usuarios": ["director"],
};

const NAV_ITEM_DEFS: NavItem[] = [
  { label: "Tablero", icon: "LayoutDashboard", href: "/" },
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

/** Legacy constant — use getNavItems(rol) for role-prefixed routes. */
export const navItems: NavItem[] = NAV_ITEM_DEFS;

/**
 * Returns nav items with role-prefixed hrefs, filtered by role access.
 * Dashboard → /{rol}, all others → /{rol}/flota/{section}
 */
export function getNavItems(rol: string): NavItem[] {
  return NAV_ITEM_DEFS
    .filter((item) => {
      const allowed = NAV_ACCESS_CONFIG[item.href];
      return !allowed || allowed.includes(rol);
    })
    .map((item) => ({
      ...item,
      href: item.href === "/" ? `/${rol}` : `/${rol}${item.href}`,
    }));
}
