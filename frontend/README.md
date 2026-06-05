# SMPV — Frontend

Cliente web del Sistema de Mantenimiento Preventivo de Vehículos, construido con **Next.js 15** (App Router) y **React 19**.

---

## Stack Tecnológico

| Tecnología          | Versión | Propósito                        |
|---------------------|---------|----------------------------------|
| Next.js             | 15.5.8  | Framework React con App Router   |
| React               | 19.1.0  | Librería UI                      |
| TypeScript          | 5.x     | Tipado estático                  |
| Tailwind CSS        | 4       | Estilos utilitarios              |
| Zustand             | 5.0.13  | Estado global                    |
| Zod                 | 4.4.3   | Validación de esquemas           |
| Framer Motion       | 12.40.0 | Animaciones                      |
| Recharts            | 3.8.1   | Gráficos y visualizaciones       |
| Lucide React        | 1.16.0  | Iconos                           |

---

## Scripts Disponibles

| Comando                | Descripción                                    |
|------------------------|------------------------------------------------|
| `npm run dev`          | Inicia servidor de desarrollo con Turbopack    |
| `npm run build`        | Construye para producción con Turbopack        |
| `npm run start`        | Inicia servidor de producción                  |
| `npm run lint`         | Ejecuta ESLint                                 |
| `npm run test`         | Tests unitarios (Vitest, modo watch)           |
| `npm run test:run`     | Tests unitarios (una sola ejecución)           |
| `npm run test:ui`      | Tests con interfaz Vitest UI                   |
| `npm run test:coverage`| Tests con reporte de cobertura                 |

---

## Testing

### Tests unitarios (Vitest)

El proyecto usa **Vitest** con **@testing-library/react** para tests de componentes y lógica.

```bash
npm run test:run          # Una sola ejecución
npm run test:coverage     # Con reporte de cobertura
```

**Cobertura actual**: ~1029 tests en 89 archivos (Vitest).

### Tests end-to-end (Playwright)

```bash
npx playwright test       # Ejecutar tests e2e
npx playwright test --ui  # Con interfaz gráfica
```

**Cobertura actual**: 2 suites e2e en `tests/e2e/`.

---

## Estructura `src/`

```
src/
├── app/                          # App Router (Next.js 15)
│   ├── (protected)/              # Rutas protegidas (requieren autenticación)
│   │   └── [rol]/                # Parámetro dinámico de rol
│   │       └── flota/            # Módulo flota
│   │           ├── alertas/
│   │           ├── configuracion/
│   │           ├── mantenimientos/
│   │           ├── piezas/
│   │           ├── reportes-averias/
│   │           ├── usuarios/
│   │           └── vehiculos/
│   ├── login/                    # Página de inicio de sesión
│   ├── globals.css               # Estilos globales
│   ├── layout.tsx                # Layout raíz
│   └── page.tsx                  # Página principal (redirección a login)
├── components/                   # Componentes UI organizados por dominio
│   ├── alertas/
│   ├── auth/
│   ├── averias/
│   ├── configuracion/
│   ├── dashboard/
│   ├── informes/
│   ├── piezas/
│   ├── solicitudes/
│   ├── ui/                       # Componentes base (Button, Input, Modal, etc.)
│   ├── usuarios/
│   └── vehiculos/
├── hooks/                        # Hooks personalizados
│   └── use-is-mobile.ts
├── lib/                          # Lógica de negocio, APIs, utilidades
│   ├── alertas/
│   ├── auth/                     # Autenticación (API, contexto, almacenamiento)
│   ├── averias/
│   ├── config/                   # Configuración (API client, theme)
│   ├── dashboard/
│   ├── hooks/                    # Hooks de lógica compartida (useDebounce, etc.)
│   ├── informes/
│   ├── navigation.ts             # Configuración de navegación
│   ├── piezas/
│   ├── solicitudes/
│   ├── usuarios/
│   └── vehiculos/
└── stores/                       # Estado global (Zustand)
    └── sidebar.ts
```

---

## Variables de Entorno

Crear un archivo `.env.local` en la raíz de `frontend/`:

| Variable               | Descripción            | Valor por defecto                 |
|------------------------|------------------------|-----------------------------------|
| `NEXT_PUBLIC_API_URL`  | URL base de la API     | `http://localhost:8000/api/`      |

> El `next.config.ts` incluye reglas de `rewrite` que redirigen `/api/*`, `/admin/*` y `/static/*` al backend (`localhost:8000`). En desarrollo no es necesario configurar `NEXT_PUBLIC_API_URL` a menos que se use explícitamente en el código.

---

## Despliegue

### Deploy en Vercel

La forma más sencilla de desplegar el frontend es usar la [plataforma de Vercel](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme), creada por los mismos desarrolladores de Next.js.

```bash
npm run build
vercel --prod
```

Consulta la [documentación de despliegue de Next.js](https://nextjs.org/docs/app/building-your-application/deploying) para más detalles sobre otras opciones de hosting.

> ⚠️ **Importante**: En producción, asegúrate de configurar las variables de entorno (`NEXT_PUBLIC_API_URL`) y de que el backend esté accesible desde la URL de despliegue.

---

## Más Información

- [Documentación de Next.js](https://nextjs.org/docs)
- [Documentación de React 19](https://react.dev/)
- [Documentación de Tailwind CSS v4](https://tailwindcss.com/)
- [Volver al README principal](../README.md)
