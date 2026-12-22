# Intranet v2 — Plataforma Operativa y Legal Modular

Plataforma integral de intranet corporativa construida como un **Monolito Modular** con **Laravel 13 + Inertia.js + React (TypeScript) + Tailwind CSS v4 + Laravel Reverb**, completamente dockerizada con **PostgreSQL 16** y **Redis 7**.

Diseñada para centralizar la operación diaria de una firma legal/corporativa: agenda con detección de empalmes, recepción inteligente con ruleta Round-Robin, pantalla kiosco en vivo, chat en tiempo real, flujos jerárquicos de RRHH, repositorio documental versionado, gestión de proyectos con cronograma Gantt y cartera de clientes VIP.

---

## Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Backend** | PHP 8.3+, Laravel 13, Inertia.js, Laravel Reverb (WebSockets), Colas en Redis |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, shadcn/ui, Lucide Icons, Recharts, PWA |
| **Base de Datos & Caché** | PostgreSQL 16, Redis 7 |
| **Calidad & Testing** | Pest PHP, Laravel Pint, TypeScript (`tsc --noEmit`), GitHub Actions CI |
| **Infraestructura** | Docker & Docker Compose (PHP-FPM, Nginx, PostgreSQL, Redis, Node/Vite, Reverb, Queue) |

---

## Arquitectura Modular (`app/Domains/`)

El backend sigue una arquitectura orientada a dominios donde cada módulo encapsula sus propios **Modelos, Actions, Services, Policies, Events y Requests**, manteniendo los controladores delgados:

- **`Core`**: Usuarios, equipos (fuente única de verdad), roles y permisos, catálogos, mapa jerárquico interactivo, frases motivacionales, notificaciones, buscador global (`Ctrl+K`) y auditoría.
- **`Agenda`**: Gestión de citas, salas y validación estricta de empalmes por sala, abogado y equipo.
- **`Recepcion`**: Captura de llamadas, notas operativas, ruleta inteligente (Round-Robin ponderado por disponibilidad y carga), pantalla Kiosco en vivo (`/pantalla-sala`) y cuestionario de satisfacción vía QR sin login.
- **`Comunicacion`**: Chat interno en tiempo real por canales de equipo y mensajes directos con WebSockets (Reverb), además de votación mensual de *Empleado del Mes* (máx. 3 votos y bloqueo entre miembros del mismo equipo).
- **`OperacionesRRHH`**: Solicitud de vacaciones/permisos (control de saldos, traslapes y doble aprobación jerárquica), viáticos con comprobación PDF/XML y reserva de flotilla vehicular sin empalmes.
- **`Documentos`**: Repositorio documental por carpetas, permisos por equipo, vista previa y control de versiones.
- **`Reportes`**: Importación asíncrona de CSV/Excel en cola, métricas en vivo desde base de datos y exportación a PDF/Excel.
- **`Proyectos`**: Módulo **Mi Equipo** con proyectos, tareas, hitos y cronograma Gantt interactivo (Semana/Mes/Trimestre) con cruce automático de vacaciones.
- **`Clientes`**: Cartera de clientes, niveles de trato (`VIP`, `Corporativo`), preferencias de atención, historial 360° y alertas de cumpleaños/aniversarios.

### Documentación de Arquitectura y Decisiones
- [Plan Maestro de Arquitectura](docs/PLAN.md)
- [Roadmap de Desarrollo](docs/ROADMAP.md)
- [Registro de Decisiones Técnicas (ADR)](docs/DECISIONS.md)

---

## Roles del Sistema

1. **Super Admin / Dirección:** Control total, catálogos, auditoría, reportes globales y publicidad de kiosco.
2. **RRHH / Administración:** Directorio, organigrama, segunda aprobación de vacaciones/viáticos, flotilla y empleado del mes.
3. **Abogado Líder (Jefe de Equipo):** Agenda del equipo, primera aprobación jerárquica, proyectos/Gantt y métricas.
4. **Colaborador / Equipo Legal:** Agenda, chat, documentos, votación, solicitudes de vacaciones/viáticos/autos y tareas.
5. **Recepción:** Llamadas, ruleta inteligente, notas, control de citas en sala y cartera de clientes.
6. **Público (Sin Login):** Pantalla Kiosco de sala de espera (`/pantalla-sala`) y cuestionario de experiencia por QR único.

---

## Levantar el Proyecto con Docker (Quick Start)

```bash
# 1. Copiar variables de entorno para Docker
cp .env.docker.example .env

# 2. Construir y levantar los contenedores (App, Nginx, PostgreSQL, Redis, Node, Reverb, Queue)
docker compose up -d --build

# 3. Generar clave de aplicación y ejecutar migraciones + seeders de demostración
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate --seed
```

### Accesos Locales
- **Aplicación web:** http://localhost:8081
- **Vite (HMR React):** http://localhost:5173
- **WebSockets (Reverb):** `ws://localhost:8082`
- **PostgreSQL:** `localhost:5432` (`intranet_v2` / `intranet` / `secret`)

### Credenciales Demo (Seeders)
Todos los usuarios de prueba utilizan la contraseña `password`:

| Rol | Correo |
| :--- | :--- |
| Super Admin / Dirección | `admin@intranet.local` |
| RRHH / Administración | `rrhh@intranet.local` |
| Abogado Líder | `lider@intranet.local` |
| Colaborador Legal | `colaborador@intranet.local` |
| Recepción | `recepcion@intranet.local` |

---

## Pruebas y Calidad de Código

El proyecto incluye pruebas de integración y reglas de negocio con **Pest PHP** (empalmes de agenda/flotilla, ruleta de recepción, aprobaciones jerárquicas, permisos por equipo, Gantt, cartera VIP), además de verificación de estilo y tipos:

```bash
# Ejecutar suite completa de pruebas (Pest)
docker compose exec app php artisan test

# Verificar estilo de código PHP (Laravel Pint)
docker compose exec app ./vendor/bin/pint --test

# Verificar tipos TypeScript y build de producción
npm run build
npx tsc --noEmit
```

---

## Capturas de Pantalla

### Dashboard Operativo por Rol (`/`)
![Dashboard Operativo](docs/screenshots/dashboard.png)

### Recepción y Ruleta Round-Robin (`/recepcion`)
![Recepción y Ruleta](docs/screenshots/recepcion.png)

### Agenda y Control de Empalmes (`/agenda`)
![Agenda de Citas](docs/screenshots/agenda.png)

### Mi Equipo — Cronograma Gantt (`/mi-equipo`)
![Mi Equipo Gantt](docs/screenshots/mi-equipo.png)

### Cartera de Clientes VIP (`/clientes`)
![Cartera de Clientes](docs/screenshots/clientes.png)

### Pantalla Kiosco en Vivo (`/pantalla-sala`)
![Pantalla Kiosco](docs/screenshots/kiosco.png)
