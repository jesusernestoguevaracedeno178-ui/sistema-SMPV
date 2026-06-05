# SMPV — Backend (API)

API REST del Sistema de Mantenimiento Preventivo de Vehículos, construida con **Django 5.2** y **Django REST Framework 3.17**.

---

## Stack Tecnológico

| Tecnología                      | Versión | Propósito                         |
|---------------------------------|---------|-----------------------------------|
| Django                          | 5.2     | Framework web                     |
| Django REST Framework (DRF)     | 3.17.1  | API REST                          |
| SimpleJWT                       | 5.x     | Autenticación JWT                 |
| django-cors-headers             | 4.x     | CORS para el frontend             |
| django-filter                   | 25.2    | Filtros avanzados para endpoints  |
| PostgreSQL                      | —       | Base de datos relacional          |
| python-dotenv                   | 1.x     | Variables de entorno              |

---

## Configuración

### 1. Entorno virtual

```bash
python -m venv .venv

# Windows:
.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate
```

### 2. Dependencias

```bash
pip install -r requirements.txt
```

### 3. Variables de entorno

Crear un archivo `.env` en `backend/`:

```env
SECRET_KEY=django-insecure-change-me-in-production
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
FRONTEND_URL=http://localhost:3000

DB_NAME=smpv_db
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432
```

### 4. Base de datos

Asegurate de tener PostgreSQL corriendo y una base de datos creada:

```bash
createdb smpv_db
```

O configurá `DB_NAME` en `.env` para que coincida con tu base de datos existente.

### 5. Migraciones

```bash
python manage.py migrate
```

### 6. Servidor de desarrollo

```bash
python manage.py runserver
```

La API corre en `http://localhost:8000/`. La interfaz de administración de Django está en `http://localhost:8000/admin/`.

---

## Testing

```bash
python manage.py test              # Todas las pruebas
python manage.py test --keepdb     # Reutilizar DB de test (más rápido)
python manage.py test core         # Solo app core
python manage.py test smpv.maintenance  # Solo app maintenance
```

**Cobertura actual**: ~547 casos de test en 33 archivos.

---

## Estructura

```
backend/
├── config/                    # Configuración de Django
│   ├── settings.py            # Settings del proyecto
│   ├── urls.py                # URLs raíz
│   ├── wsgi.py / asgi.py      # Entry points WSGI/ASGI
│   └── exceptions.py          # Manejador global de excepciones DRF
├── core/                      # App core
│   ├── models.py              # Usuario, UserPreference (modelo de auth personalizado)
│   ├── views.py               # Endpoints de auth
│   ├── serializers.py         # Serializers de auth
│   ├── permissions.py         # Permisos personalizados
│   ├── validators.py          # Validadores (StrongPasswordValidator)
│   ├── admin.py               # Configuración del admin
│   └── tests.py               # Tests de core
├── smpv/
│   └── maintenance/           # App principal de mantenimiento
│       ├── models.py          # Vehículo, Mantenimiento, Alerta, Pieza, etc.
│       ├── views.py           # Vistas y ViewSets DRF
│       ├── serializers.py     # Serializers DRF
│       ├── filters.py         # Filtros (django-filter)
│       ├── permissions.py     # Permisos por acción
│       ├── signals.py         # Señales (notificaciones, etc.)
│       └── tests/             # Tests organizados por módulo
├── manage.py
└── requirements.txt
```

---

## Endpoints Principales

| Endpoint                     | Métodos         | Descripción                     |
|------------------------------|-----------------|---------------------------------|
| `/api/auth/token/`           | POST            | Obtener token JWT               |
| `/api/auth/token/refresh/`   | POST            | Refrescar token JWT             |
| `/api/auth/me/`              | GET, PATCH      | Perfil del usuario autenticado  |
| `/api/vehiculos/`            | GET, POST       | CRUD de vehículos               |
| `/api/mantenimientos/`       | GET, POST, etc. | Órdenes de mantenimiento        |
| `/api/alertas/`              | GET, POST, etc. | Alertas preventivas             |
| `/api/piezas/`               | GET, POST, etc. | Gestión de piezas y repuestos   |
| `/api/informes/`             | GET, POST       | Informes de confiabilidad       |
| `/api/dashboard/`            | GET             | Datos resumidos para dashboard  |

La documentación completa de los endpoints está disponible en `config/urls.py` y los ViewSets de `smpv/maintenance/views.py`.

---

## Comandos Útiles

```bash
# Crear migraciones después de cambiar modelos
python manage.py makemigrations

# Aplicar migraciones
python manage.py migrate

# Recolectar archivos estáticos
python manage.py collectstatic

# Crear superusuario
python manage.py createsuperuser

# Shell de Django
python manage.py shell
```

---

## Más Información

- [Documentación de Django 5.2](https://docs.djangoproject.com/en/5.2/)
- [Documentación de DRF 3.17](https://www.django-rest-framework.org/)
- [Documentación de SimpleJWT](https://django-rest-framework-simplejwt.readthedocs.io/)
- [Volver al README principal](../README.md)
