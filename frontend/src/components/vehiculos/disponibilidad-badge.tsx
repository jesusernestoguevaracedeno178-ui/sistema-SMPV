export interface DisponibilidadBadgeProps {
  disponible: boolean;
}

export function DisponibilidadBadge({ disponible }: DisponibilidadBadgeProps) {
  return (
    <span
      data-testid="disponibilidad-badge"
      data-disponible={disponible}
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
        disponible
          ? "bg-cyan-500/15 text-accent-cyan"
          : "bg-gray-500/15 text-gray-400"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          disponible ? "bg-cyan-500" : "bg-gray-500"
        }`}
      />
      {disponible ? "Disponible" : "No Disponible"}
    </span>
  );
}
