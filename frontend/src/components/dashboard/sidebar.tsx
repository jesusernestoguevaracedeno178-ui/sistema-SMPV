"use client";

import Link from "next/link";
import {
  LayoutDashboard,
  Truck,
  Wrench,
  AlertTriangle,
  Bell,
  FileText,
  Package,
  Users,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { useFleetStatus } from "@/lib/dashboard/fleet-status-context";
import { canManage, NAV_ACCESS_CONFIG } from "@/components/auth/route-guard";

export interface NavItem {
  label: string;
  icon: string;
  href: string;
}

export interface FleetStatusItem {
  label: string;
  count: number;
  color: string;
}

export interface SidebarProps {
  navItems: NavItem[];
  activeItem: string;
  collapsed?: boolean;
  userRol?: string;
}

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Truck,
  Wrench,
  AlertTriangle,
  Bell,
  FileText,
  Package,
  Users,
  BarChart3,
  Settings,
};

function NavItemLink({
  item,
  isActive,
  collapsed,
}: {
  item: NavItem;
  isActive: boolean;
  collapsed?: boolean;
}) {
  const Icon = iconMap[item.icon] || LayoutDashboard;

  return (
    <Link
      href={item.href}
      className={`nav-item ${isActive ? "active" : ""}`}
      title={collapsed ? item.label : undefined}
    >
      <Icon className="nav-icon" />
      {!collapsed && <span>{item.label}</span>}
    </Link>
  );
}

function FleetStatusCardSkeleton() {
  return (
    <div className="glass-card mx-3 mb-4 p-3">
        <p className="text-xs font-medium text-text-muted mb-2 uppercase tracking-wider">
          Flota en sitio
        </p>
        <div className="flex items-center gap-3">
          <div className="skeleton h-20 w-20 rounded-full flex-shrink-0" />
        <div className="flex flex-col gap-2 flex-1">
          <div className="skeleton h-3 w-16 rounded" />
          <div className="skeleton h-3 w-20 rounded" />
          <div className="skeleton h-3 w-24 rounded" />
        </div>
      </div>
    </div>
  );
}

function FleetStatusCard({
  collapsed,
}: {
  collapsed?: boolean;
}) {
  const { fleetStatus, loading } = useFleetStatus();

  if (collapsed) return null;

  if (loading || fleetStatus === null) {
    return <FleetStatusCardSkeleton />;
  }

  const total = fleetStatus.reduce((sum, item) => sum + item.count, 0);
  const circumference = 2 * Math.PI * 36;
  let offset = 0;

  return (
    <div className="glass-card mx-3 mb-4 p-3">
      <p className="text-xs font-medium text-text-muted mb-2 uppercase tracking-wider">
        Flota en sitio
      </p>
      <div className="flex items-center gap-3">
        {/* Pie chart indicator using SVG circle segments */}
        <div className="relative h-20 w-20 flex-shrink-0">
          <svg width="80" height="80" viewBox="0 0 80 80" className="-rotate-90" role="img" aria-label={`Total: ${total} vehículos`}>
            {fleetStatus.map((item) => {
              const percentage = total > 0 ? item.count / total : 0;
              const segmentLength = circumference * percentage;
              const strokeDashoffset = -offset;
              offset += segmentLength;

              return (
                <circle
                  key={item.label}
                  cx="40"
                  cy="40"
                  r="36"
                  fill="none"
                  stroke={item.color}
                  strokeWidth="8"
                  strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="butt"
                  className="transition-all duration-500"
                />
              );
            })}
            {/* Center dot */}
            <circle cx="40" cy="40" r="16" fill="#0b0f1a" />
            <text
              x="40"
              y="40"
              textAnchor="middle"
              dy="4"
              fill="white"
              fontSize="14"
              fontWeight="bold"
              data-testid="fleet-total"
            >
              {total}
            </text>
          </svg>
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-1.5">
          {fleetStatus.map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-xs text-text-muted flex-1">{item.label}</span>
              <span className="text-xs text-text-primary font-medium">{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Sidebar({
  navItems,
  activeItem,
  collapsed = false,
  userRol,
}: SidebarProps) {
  const filteredNavItems = userRol
    ? navItems.filter((item) => {
        const restricted = NAV_ACCESS_CONFIG[item.href];
        return !restricted || canManage(userRol, restricted);
      })
    : navItems;

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      {/* Logo */}
      {!collapsed && (
        <div className="flex flex-col items-start px-5 pt-6 pb-6 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Truck className="h-5 w-5 text-text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-text-primary tracking-tight">
                MUNI FLOTA
              </h1>
              <p className="text-xs text-text-dim leading-tight max-w-[180px]">
                Sistema de Mantenimiento Preventivo Municipal
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 scrollbar-thin min-h-0">
        {filteredNavItems.map((item) => (
          <NavItemLink
            key={item.href}
            item={item}
            isActive={activeItem === item.href}
            collapsed={collapsed}
          />
        ))}
      </nav>

      {/* Fleet Status */}
      <FleetStatusCard collapsed={collapsed} />
    </aside>
  );
}
