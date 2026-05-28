import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/flota", destination: "/" },
      { source: "/flota/:path*", destination: "/:path*" },
    ];
  },
  async redirects() {
    return [
      { source: "/vehiculos/:path*", destination: "/flota/vehiculos/:path*", permanent: true },
      { source: "/vehiculos", destination: "/flota/vehiculos", permanent: true },
      { source: "/mantenimientos/:path*", destination: "/flota/mantenimientos/:path*", permanent: true },
      { source: "/mantenimientos", destination: "/flota/mantenimientos", permanent: true },
      { source: "/reportes-averias/:path*", destination: "/flota/reportes-averias/:path*", permanent: true },
      { source: "/reportes-averias", destination: "/flota/reportes-averias", permanent: true },
      { source: "/alertas/:path*", destination: "/flota/alertas/:path*", permanent: true },
      { source: "/alertas", destination: "/flota/alertas", permanent: true },
      { source: "/solicitudes/:path*", destination: "/flota/solicitudes/:path*", permanent: true },
      { source: "/solicitudes", destination: "/flota/solicitudes", permanent: true },
      { source: "/piezas/:path*", destination: "/flota/piezas/:path*", permanent: true },
      { source: "/piezas", destination: "/flota/piezas", permanent: true },
      { source: "/usuarios/:path*", destination: "/flota/usuarios/:path*", permanent: true },
      { source: "/usuarios", destination: "/flota/usuarios", permanent: true },
      { source: "/reportes/:path*", destination: "/flota/reportes/:path*", permanent: true },
      { source: "/reportes", destination: "/flota/reportes", permanent: true },
      { source: "/configuracion/:path*", destination: "/flota/configuracion/:path*", permanent: true },
      { source: "/configuracion", destination: "/flota/configuracion", permanent: true },
    ];
  },
};

export default nextConfig;
