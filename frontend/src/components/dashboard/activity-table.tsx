"use client";

import { useIsMobile } from "@/hooks/use-is-mobile";
import type { ActivityItem } from "@/lib/dashboard/types";

export interface ActivityTableProps {
  activities: ActivityItem[];
  loading: boolean;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const typeConfig: Record<string, { label: string; dotClass: string; badgeClass: string }> = {
  averia: { label: "Avería", dotClass: "bg-red-500", badgeClass: "bg-red-500/15 text-red-400" },
  alerta: { label: "Alerta", dotClass: "bg-amber-500", badgeClass: "bg-amber-500/15 text-amber-400" },
  informe: { label: "Informe", dotClass: "bg-blue-500", badgeClass: "bg-blue-500/15 text-accent-blue" },
};

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-3 border-b border-border-subtle last:border-0">
      <div className="skeleton h-8 w-8 rounded-full" />
      <div className="space-y-1.5 flex-1">
        <div className="skeleton h-3 w-3/4" />
        <div className="skeleton h-2 w-1/2" />
      </div>
      <div className="skeleton h-2 w-16" />
    </div>
  );
}

function SkeletonActivityCard() {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="skeleton h-8 w-8 rounded-full" />
        <div className="space-y-1.5 flex-1">
          <div className="skeleton h-3 w-3/4" />
          <div className="skeleton h-2 w-1/2" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-3 w-24 rounded" />
      </div>
    </div>
  );
}

function ActivityCard({ activity }: { activity: ActivityItem }) {
  const typeInfo = typeConfig[activity.type] || { label: activity.type, dotClass: "bg-gray-500", badgeClass: "bg-gray-500/15 text-gray-400" };

  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${typeInfo.dotClass}`} />
          <p className="text-sm font-medium text-text-primary truncate">
            {activity.description}
          </p>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${typeInfo.badgeClass}`}>
          {typeInfo.label}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div>
          <span className="text-text-dim">Vehículo: </span>
          <span className="text-text-primary">#{activity.vehicleId}</span>
        </div>
        <div>
          <span className="text-text-dim">Fecha: </span>
          <span className="text-text-primary">{formatDate(activity.timestamp)}</span>
        </div>
      </div>
    </div>
  );
}

export function ActivityTable({ activities, loading }: ActivityTableProps) {
  const isMobile = useIsMobile();

  if (loading) {
    return (
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Actividad Reciente</h2>
        {isMobile ? (
          <div
            className="grid grid-cols-1 gap-3"
            data-testid="activity-table-mobile"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonActivityCard key={i} />
            ))}
          </div>
        ) : (
          <div className="glass-card p-4">
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
        )}
      </section>
    );
  }

  const showEmpty = !activities || activities.length === 0;

  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold text-text-primary mb-4">Actividad Reciente</h2>

      {/* Desktop Table */}
      {!isMobile && (
        <div className="glass-card overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border-subtle">
                <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">Actividad</th>
                <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">Vehículo</th>
                <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">Fecha</th>
                <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">Estado</th>
              </tr>
            </thead>
            <tbody>
              {showEmpty ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-text-dim text-sm">
                    Sin actividad reciente
                  </td>
                </tr>
              ) : (
                activities.slice(0, 10).map((activity, index) => {
                  const typeInfo = typeConfig[activity.type] || { label: activity.type, dotClass: "bg-gray-500", badgeClass: "bg-gray-500/15 text-gray-400" };
                  return (
                    <tr
                      key={activity.id}
                      className={`border-b border-border-subtle last:border-0 ${index % 2 === 1 ? "bg-bg-elevated" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${typeInfo.dotClass}`} />
                          <div>
                            <span className="text-sm text-text-primary block">{activity.description}</span>
                            <span className="text-[10px] text-text-dim">{typeInfo.label}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-text-muted">
                        #{activity.vehicleId}
                      </td>
                      <td className="px-4 py-3 text-sm text-text-muted">
                        {formatDate(activity.timestamp)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${typeInfo.badgeClass}`}>
                          {typeInfo.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile Card Grid */}
      {isMobile && (
        <div
          className="grid grid-cols-1 gap-3"
          data-testid="activity-table-mobile"
        >
          {showEmpty ? (
            <div className="glass-card p-6 text-center text-text-dim text-sm">
              Sin actividad reciente
            </div>
          ) : (
            activities.slice(0, 10).map((activity) => (
              <ActivityCard key={activity.id} activity={activity} />
            ))
          )}
        </div>
      )}
    </section>
  );
}
