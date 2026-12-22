# Reporte de Auditoría QA — Etapas 0, 1 y 2

**Fecha:** 2026-12-21  
**Entorno:** `http://localhost:8081` (Docker: Nginx + PHP-FPM + PostgreSQL 16 + Redis 7 + Vite)  
**Alcance:** Validación técnica (TypeScript, Pint, Pest) y recorrido funcional en navegador real con roles `SuperAdmin` (`admin@intranet.local`) y `Collaborator` (`colaborador@intranet.local`).

---

## 1. Resumen Ejecutivo

- **Backend y pruebas automatizadas:** La lógica de negocio, modelos, políticas y endpoints responden correctamente (48 pruebas Pest / 389 aserciones pasando en la última corrida previa al reporte; `npx tsc --noEmit` sin errores).
- **Hallazgo crítico en navegador:** Todas las mutaciones Inertia (`POST` / `DELETE` como login, logout, alta/cancelación de citas, registro de llamadas, notas y publicidad) se ejecutan en el servidor, pero la redirección XHR posterior falla en el navegador con `status: 0`, dejando los modales abiertos y sin mostrar errores de validación ni mensajes flash hasta recargar manualmente.
- **Estilo PHP (Pint):** `./vendor/bin/pint --test` reportó 11 archivos con detalles menores de formato.

---

## 2. Matriz de Resultados por Módulo

| Módulo / Ruta | Estado | Observaciones |
| :--- | :---: | :--- |
| **Login / Logout** (`/login`, `/logout`) | **CON FALLO UX** | Autentica y cierra sesión en backend, pero el `POST` de Inertia se queda colgado (`status: 0`) hasta recargar manualmente. |
| **Home** (`/`) | **FUNCIONA (detalle visual)** | Widget *Frase del Día*, tarjetas de acceso rápido y campana de notificaciones renderizan bien. En Dominios Modulares, `OperacionesRRHH` queda pegado a `app/Domains`. |
| **Notificaciones** (`/notificaciones`) | **CON DETALLE** | La vista funciona y filtra bien, pero en el menú desplegable de la campana el enlace `"Ver centro de notificaciones →"` cierra el menú sin navegar. |
| **Directorio y Organigrama** (`/directorio`) | **FUNCIONA** | Búsqueda, filtros por Área/Equipo y árbol jerárquico interactivo funcionan correctamente. |
| **Equipos** (`/equipos`) | **FUNCIONA** | Renderiza los 3 equipos con líderes, colores e integrantes. |
| **Catálogos** (`/catalogos`) | **FUNCIONA (detalle copy)** | Las 5 pestañas (`Áreas`, `Puestos`, `Salas`, `Vehículos`, `Días Festivos`) cargan bien. El botón dice `"Nuevo Área"` / `"Nuevo Sala"` (género). |
| **Frases** (`/frases`) | **FUNCIONA (detalle visual)** | Listado correcto. El botón `"+ Nueva Frase"` se parte en dos líneas. |
| **Agenda** (`/agenda`) | **CON FALLO UX** | Vistas (`Citas de hoy`, `Activas`, `Canceladas`, `Calendario`) funcionan. Alta, validación de empalme y cancelación operan en backend, pero el `POST` devuelve `status: 0` y no muestra errores de empalme ni cierra el modal sin recargar. |
| **Recepción** (`/recepcion`) | **CON FALLO UX** | La ruleta inteligente asigna correctamente y actualiza la carga en `Disponibilidad (Ruleta)`, pero `POST`/`DELETE` de llamadas y notas se quedan colgados (`status: 0`) hasta recargar. |
| **Publicidad Kiosco** (`/kiosco/publicidad`) | **CON FALLO UX** | Crea y elimina anuncios en backend, con el mismo cuelgue `status: 0` en Inertia. |
| **Pantalla Kiosco** (`/pantalla-sala`) | **FUNCIONA** | Vista pública en tema oscuro muestra correctamente los anuncios activos y la sala de espera. |
| **Encuesta QR** (`/encuesta/{token}`) | **FUNCIONA** | Carga sin login para tokens válidos y responde `404` para tokens inválidos. |
| **Permisos por Rol** (`colaborador@intranet.local`) | **FUNCIONA** | Oculta correctamente botones de administración en Catálogos, Equipos, Recepción y Publicidad Kiosco. |

---

## 3. Hallazgos Priorizados para Mejora

### Prioridad Alta (Bloqueante para UX en navegador)
1. **Redirecciones Inertia con `status: 0` en puerto `8081`:**
   - **Causa probable:** Al correr Nginx en `localhost:8081` dentro de Docker, los redirects `302` de Laravel pueden estar perdiendo el puerto `:8081` (redirigiendo a `http://localhost/...` en puerto `80`), lo que provoca bloqueo CORS en la petición XHR de Inertia (`status: 0`).
   - **Acción:** Revisar `docker/nginx/default.conf` (`fastcgi_param HTTP_HOST $http_host;` / cabeceras de puerto) y la configuración de URL/proxies en Laravel para que todas las redirecciones conserven `http://localhost:8081`.

### Prioridad Media (Calidad de código, idioma y navegación)
2. **Enlace `"Ver centro de notificaciones →"` en la campana (`AppLayout.tsx`):** Asegurar que navegue a `/notificaciones` al hacer clic (no solo cerrar el dropdown).
3. **Idioma de fechas y categorías (i18n):**
   - Agregar `APP_LOCALE=es` y `APP_FALLBACK_LOCALE=es` en `.env` / `.env.docker.example` para que `diffForHumans()` muestre `"hace 20 minutos"` en lugar de `"20 minutes ago"`.
   - Traducir etiquetas de categoría de notificación (`"system"` → `"Sistema"`, `"reception"` → `"Recepción"`, `"agenda"` → `"Agenda"`).
4. **Formato de código PHP (Laravel Pint):** Ejecutar `./vendor/bin/pint` para corregir los 11 archivos con detalles de estilo.

### Prioridad Baja (Pulido visual / UI)
5. **Concordancia de género en `/catalogos`:** Cambiar `"Nuevo Área"` y `"Nuevo Sala"` por `"Nueva Área"` y `"Nueva Sala"`.
6. **Espaciado en `Home.tsx`:** Dar margen/truncado en tarjetas de Dominios Modulares para que `OperacionesRRHH` no toque `app/Domains`.
7. **Botón `"+ Nueva Frase"` en `/frases`:** Agregar `whitespace-nowrap` para evitar salto de línea.
8. **Tiempos de carga iniciales en Docker Windows:** Evaluar caché de autoload/config o montaje de `vendor/` en volumen Docker si los `GET` iniciales siguen superando 10s en desarrollo.

---

## 4. Próximo Paso Sugerido
Resolver los puntos de **Prioridad Alta y Media** (especialmente el redirect `:8081` en Nginx/Inertia, `APP_LOCALE=es`, el enlace del dropdown de notificaciones y Pint) y revalidar en navegador antes de iniciar la **Etapa 3 (Chat Reverb + Empleado del Mes)**.
