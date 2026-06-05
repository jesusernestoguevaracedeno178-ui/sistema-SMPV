# SMPV — Sistema de Mantenimiento Preventivo de Vehículos

**SMPV** es un sistema web full-stack para la gestión de mantenimiento preventivo de flotas vehiculares. Permite administrar vehículos, programar mantenimientos, registrar averías, controlar piezas y repuestos, y generar informes de confiabilidad.

> ⚠️ **Estado actual**: Desarrollo activo. Este documento refleja la estructura y herramientas del proyecto a junio de 2026.

---

## Stack Tecnológico

| Capa       | Tecnología                           | Versión   |
|------------|--------------------------------------|-----------|
| Frontend   | [Next.js](https://nextjs.org/) (App Router) | 15.5.8 |
|            | [React](https://react.dev/)          | 19.1.0    |
|            | [TypeScript](https://www.typescriptlang.org/) | 5.x   |
|            | [Tailwind CSS](https://tailwindcss.com/) | 4     |
|            | [Zustand](https://zustand-demo.pmnd.rs/) | 5.0.13 |
|            | [Zod](https://zod.dev/)              | 4.4.3     |
| Backend    | [Django](https://www.djangoproject.com/) | 5.2    |
|            | [Django REST Framework](https://www.django-rest-framework.org/) | 3.17.1 |
|            | [SimpleJWT](https://django-rest-framework-simplejwt.readthedocs.io/) | 5.x |
|            | [PostgreSQL](https://www.postgresql.org/) | —     |
| Testing    | [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) | — |
|            | [Playwright](https://playwright.dev/) | 1.60    |
|            | [unittest](https://docs.python.org/3/library/unittest.html) (Django) | — |

---

## Prerrequisitos

- **Node.js** ≥ 22 (v22.21.0 recomendada)
- **npm** ≥ 10 (v10.9.4)
- **Python** ≥ 3.14
- **PostgreSQL** ≥ 15 (o Docker con imagen de PostgreSQL)
- **Git**

---

## Configuración Rápida

### 1. Clonar el repositorio

```bash
git clone <url-del-repositorio>
cd smpv-c
```

### 2. Backend — Entorno virtual y dependencias

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt

# Crear archivo .env (ver sección Variables de Entorno)
cp .env.example .env   # o crear manualmente

# Ejecutar migraciones
python manage.py migrate

# Iniciar servidor de desarrollo
python manage.py runserver
```

El backend corre en `http://localhost:8000/`.

### 3. Frontend — Dependencias y desarrollo

```bash
cd frontend
npm install
npm run dev
```

El frontend corre en `http://localhost:3000/`. El `next.config.ts` redirige las rutas `/api/*` y `/admin/*` al backend (`localhost:8000`).

---

## Variables de Entorno

### Backend (`backend/.env`)

| Variable           | Descripción                       | Valor por defecto              |
|--------------------|-----------------------------------|--------------------------------|
| `SECRET_KEY`       | Clave secreta de Django           | `django-insecure-change-me...` |
| `DEBUG`            | Modo debug (`True`/`False`)       | `False`                        |
| `ALLOWED_HOSTS`    | Hosts permitidos (coma separada)  | `localhost,127.0.0.1`          |
| `FRONTEND_URL`     | URL del frontend (CORS/CSRF)      | `http://localhost:3000`        |
| `DB_NAME`          | Nombre de la base de datos        | `smpv_db`                      |
| `DB_USER`          | Usuario de PostgreSQL             | `postgres`                     |
| `DB_PASSWORD`      | Contraseña de PostgreSQL          | `postgres`                     |
| `DB_HOST`          | Host de PostgreSQL                | `localhost`                    |
| `DB_PORT`          | Puerto de PostgreSQL              | `5432`                         |

### Frontend (`frontend/.env.local`)

| Variable               | Descripción                       | Valor por defecto              |
|------------------------|-----------------------------------|--------------------------------|
| `NEXT_PUBLIC_API_URL`  | URL base de la API                | `http://localhost:8000/api/`   |

---

## Estructura del Repositorio

```
smpv-c/
├── backend/                    # API Django + DRF
│   ├── config/                 # Configuración de Django (settings, urls, wsgi, asgi)
│   ├── core/                   # App core: modelos (Usuario), auth, validators
│   ├── smpv/
│   │   └── maintenance/        # App principal: vehículos, mantenimientos, alertas, etc.
│   ├── manage.py
│   └── requirements.txt
├── frontend/                   # Cliente Next.js (App Router)
│   ├── src/
│   │   ├── app/                # Rutas y páginas (App Router)
│   │   ├── components/         # Componentes UI organizados por dominio
│   │   ├── hooks/              # Hooks personalizados
│   │   ├── lib/                # Lógica de negocio, APIs, utilidades
│   │   └── stores/             # Estado global con Zustand
│   ├── tests/e2e/              # Tests end-to-end con Playwright
│   ├── next.config.ts
│   └── package.json
└── docs/                       # Documentación adicional (en desarrollo)
```

---

## Testing

### Frontend — Tests unitarios (Vitest)

```bash
cd frontend
npm run test          # Modo watch
npm run test:run      # Una sola ejecución
npm run test:coverage # Con cobertura
npm run test:ui       # Interfaz Vitest UI
```

**Cobertura actual**: ~1029 tests (Vitest) + 2 tests end-to-end (Playwright).

### Backend — Tests Django

```bash
cd backend
python manage.py test
python manage.py test --keepdb  # Reutilizar DB de test
```

**Cobertura actual**: ~547 casos de test (33 archivos).

---

## Documentación por Área

- [`frontend/README.md`](frontend/README.md) — Stack frontend, scripts, estructura `src/`, testing
- [`backend/README.md`](backend/README.md) — Stack backend, setup, migraciones, variables de entorno

---

## Licencia

Proyecto interno — uso autorizado según políticas de la organización.
