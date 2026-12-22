# Plan Detallado de Mejoras — Intranet v2 (Post-Etapa 5)

> Documento vivo de mejoras de **Rendimiento, Seguridad, Funcionamiento en Tiempo Real y UI/UX** sobre la base completada de las Etapas 0–5.

---

## Convención: ¿Por qué en `docs/` y no en un Skill?
- Este archivo pertenece a `docs/` porque es un **plan de trabajo evolutivo** (con entregables y checkboxes que se completan una vez).
- Los **Skills** se reservan para procesos repetibles (por ejemplo, un futuro skill de auditoría QA o despliegue).

---

## Paquete 1 — Rendimiento, Seguridad, Usuarios y Auditoría

### 1.1 Rendimiento en Docker (Windows) y Paginación
- **Objetivo:** Reducir tiempos de respuesta en desarrollo Docker y evitar consultas sin límite conforme crezca la base de datos.
- **Acciones:**
  1. Revisar [compose.yaml](compose.yaml) y [local.ini](../docker/php/local.ini) para optimizar lectura de `vendor/` / `opcache` (por ejemplo, `opcache.revalidate_freq=10` en local y caché de rutas/configuración cuando aplique).
  2. Agregar `paginate(15)` (con `withQueryString()`) y componente reutilizable de paginación en React (`resources/js/Components/Pagination.tsx`) en:
     - `AppointmentController@index` (`/agenda`)
     - `ReceptionController@index` (`/recepcion`)
     - `DocumentController@index` (`/documentos`)
     - `LeaveRequestController@index` (`/vacaciones`)
     - `ExpenseRequestController@index` (`/viaticos`)
     - `VehicleReservationController@index` (`/flotilla`)
     - `NotificationController@index` (`/notificaciones`)
- **Pruebas:** Verificar que la paginación preserve filtros (`?view=`, `?q=`, `?folder=`) y no rompa pruebas Pest existentes.

### 1.2 Seguridad HTTP y Rate Limiting
- **Objetivo:** Proteger endpoints públicos y de autenticación contra fuerza bruta y ataques comunes de navegador.
- **Acciones:**
  1. Configurar `RateLimiter::for('login', ...)` (máx. 5 intentos por minuto por correo + IP) en `AppServiceProvider` y aplicarlo a `POST /login`.
  2. Aplicar throttle (`throttle:60,1`) a rutas públicas `/encuesta/{token}` y `/pantalla-sala`.
  3. Crear middleware `SecurityHeadersMiddleware` en `bootstrap/app.php` agregando:
     - `X-Frame-Options: SAMEORIGIN`
     - `X-Content-Type-Options: nosniff`
     - `Referrer-Policy: strict-origin-when-cross-origin`
- **Pruebas Pest:** `SecurityHeadersTest` (verifica headers y bloqueo `429` tras exceder intentos en `/login`).

### 1.3 Administración de Usuarios (`/usuarios`) y Perfil (`/perfil`)
- **Objetivo:** Permitir gestionar cuentas desde la UI usando `UserPolicy` ya existente.
- **Acciones:**
  1. **Controlador y Actions (`app/Domains/Core/`):**
     - `UserController` (`index`, `store`, `update`, `toggleActive`) bajo `/usuarios` (autorizado por `UserPolicy`).
     - `CreateUserAction`, `UpdateUserAction` (con cambio de rol restringido a `SuperAdmin` vía `updateRole`).
     - `ProfileController` (`/perfil`) para que cualquier usuario autenticado actualice su nombre y cambie su contraseña validando `current_password`.
  2. **Frontend:**
     - `resources/js/Pages/Core/Users/Index.tsx` (tabla con búsqueda, alta, edición de rol/equipo y activar/desactivar).
     - `resources/js/Pages/Core/Profile/Edit.tsx` (enlace desde el nombre de usuario en `AppLayout.tsx`).
- **Pruebas Pest:** `UserManagementTest` (creación, cambio de rol solo por `SuperAdmin`, bloqueo de auto-desactivación, cambio de contraseña en `/perfil`).

### 1.4 Bitácora de Auditoría (`Core\AuditLog`)
- **Objetivo:** Trazabilidad de acciones críticas como indica [PLAN.md](PLAN.md).
- **Acciones:**
  1. Migración `audit_logs` (`id`, `user_id`, `action`, `auditable_type`, `auditable_id`, `metadata` JSON, `ip_address`, `created_at`).
  2. `RecordAuditAction` invocado en: cambios de rol/estado de usuarios, aprobación/rechazo de vacaciones y viáticos, cierre de viáticos, eliminación de documentos y publicación de Empleado del Mes.
  3. Vista de consulta `/auditoria` solo para `SuperAdmin` (`access-admin`).
- **Pruebas Pest:** `AuditLogTest` (verifica registro en BD y restricción `403` para roles no administradores).

---

## Paquete 2 — Funcionamiento en Tiempo Real (Laravel Reverb + Queue Worker)

### 2.1 Infraestructura Docker (`reverb` y `queue`)
- **Objetivo:** Pasar de *polling* cada 5s a WebSockets reales y procesamiento automático en cola.
- **Acciones:**
  1. Instalar `laravel/reverb` en Composer y `laravel-echo` + `pusher-js` en `package.json`.
  2. Configurar `routes/channels.php` con autorización privada para `chat.{channelId}` (usando `ChatChannelPolicy`) y canal público `kiosk-screen`.
  3. Agregar servicios `reverb` (`php artisan reverb:start --host=0.0.0.0 --port=8080`) y `queue` (`php artisan queue:work --sleep=3 --tries=3`) en [compose.yaml](compose.yaml) y variables `REVERB_*` / `VITE_REVERB_*` en `.env` y `.env.docker.example`.
  4. Conectar `window.Echo` en `resources/js/bootstrap.ts` e integrarlo en:
     - `Chat/Index.tsx` (escucha `message.sent` en `private("chat.{id}")`).
     - `Public/KioskScreen.tsx` (escucha `appointment.called` en `channel("kiosk-screen")`).
- **Pruebas:** Verificar autorización de canales en `routes/channels.php`, build de Vite y prueba en vivo entre dos pestañas.

---

## Paquete 3 — Pulido UI/UX

### 3.1 Navegación Agrupada y Toasts Globales
- **Acciones:**
  1. Agrupar el menú lateral en [AppLayout.tsx](file:///c:/Users/daniel.martinezr/.gemini/antigravity/scratch/intranet-v2/resources/js/Layouts/AppLayout.tsx) en 4 bloques (`Principal`, `Operación`, `RRHH y Flotilla`, `Administración`).
  2. Reemplazar los banners estáticos de `flash.success` / `flash.error` por un componente `ToastContainer` con cierre manual y auto-cierre a los 4 segundos.
  3. Crear componente `ConfirmModal.tsx` para reemplazar todos los `window.confirm(...)` nativos en Catálogos, Equipos, Frases, Empleado del Mes y Documentos.

### 3.2 Código QR Visual (SVG) en Agenda
- **Acciones:**
  1. Agregar generación de QR en SVG (paquete ligero como `qrcode.react` o `simplesoftwareio/simple-qrcode`) en un modal **"Compartir Encuesta QR"** dentro de `Agenda/Index.tsx`, con botón de copiar enlace e imprimir.

---

## Orden de Ejecución Recomendado
1. **Paquete 1** (1.1 → 1.2 → 1.3 → 1.4) + `./vendor/bin/pint --test` + `./vendor/bin/pest` + `npm run build`
2. **Paquete 2** (2.1) + verificación WebSockets y Worker en Docker
3. **Paquete 3** (3.1 → 3.2) + auditoría final en navegador
