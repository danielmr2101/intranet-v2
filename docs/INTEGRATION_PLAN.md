# Plan de Integración Inteligente y Proactividad — Etapa 9

> Este plan conecta los módulos existentes de **Intranet v2** entre sí, convierte el Inicio en un centro operativo real y añade capacidades proactivas de búsqueda, recordatorios y analítica.

---

## Fase 1 — Conexión Cartera de Clientes ↔ Agenda y Recepción
- **Autocompletado y alerta VIP en Recepción:** Al capturar una llamada en la barra rápida o modal completo, sugerir clientes de la cartera y mostrar automáticamente un badge dorado `VIP` junto con sus preferencias de trato especial.
- **Autocompletado y alerta VIP en Agenda:** Al programar o editar una cita, sugerir clientes registrados, prellenar teléfono/correo y mostrar sus preferencias de atención en la tarjeta de la cita.
- **Vista 360° en Clientes (`/clientes`):** Permitir abrir el historial rápido de citas y llamadas recientes vinculadas al cliente (por coincidencia de nombre/correo).

## Fase 2 — Home Dashboard Operativo en Vivo
- **Controlador dedicado (`HomeController`):** Alimentar `Home.tsx` con datos reales filtrados por rol y equipo del usuario autenticado:
  - **Citas de hoy** (próximas citas del usuario/equipo).
  - **Mis actividades pendientes** de `Mi Equipo` (con acceso directo para actualizar avance).
  - **Aprobaciones pendientes** (Vacaciones y Viáticos para Abogado Líder y RRHH/Admin).
  - **Felicitaciones de hoy** (cumpleaños/aniversarios de clientes del día).

## Fase 3 — Buscador Global (`Ctrl + K`) y Recordatorios Automáticos
- **Paleta de Comandos (`Ctrl + K` / `Cmd + K`):** Endpoint ligero de búsqueda (`/buscar`) + modal rápido en `AppLayout.tsx` para saltar a módulos, colaboradores, clientes, documentos y proyectos.
- **Scheduler diario (`intranet:daily-reminders`):** Comando Artisan programado en `routes/console.php` para enviar notificaciones internas cada mañana sobre:
  - Cumpleaños/aniversarios de clientes del día.
  - Actividades e hitos de `Mi Equipo` que vencen en las próximas 24 horas.

## Fase 4 — Analítica y Auditoría Unificada
- **Reportes (`/reportes`):** Incorporar métricas de cumplimiento de proyectos/metas por equipo y distribución de cartera de clientes (VIP / Corporativo / Frecuente) con gráficas `recharts`.
- **Auditoría (`/auditoria`):** Registrar en `audit_logs` la creación/eliminación de proyectos, tareas críticas y clientes.
- **Cobertura de pruebas Pest:** Suite de pruebas para cada fase garantizando permisos, visibilidad por equipo y regresiones en cero.
