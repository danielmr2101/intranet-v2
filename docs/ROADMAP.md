# Roadmap de Desarrollo — Intranet v2

> Actualiza este archivo marcando `[x]` conforme se completen los módulos y haz commit de cada avance.

## Etapa 0 — Fundación e Infraestructura
- [x] Crear proyecto base Laravel + Inertia + React + TypeScript + Tailwind
- [x] Configurar entorno Docker (`Dockerfile`, `compose.yaml`, Nginx, PostgreSQL, Redis)
- [x] Inicializar repositorio Git y documentación viva (`docs/`, `AGENTS.md`)
- [x] Verificar contenedores Docker arriba y migraciones corriendo en PostgreSQL
- [x] Configurar Layout base responsive + PWA manifest + Pest PHP

## Etapa 1 — Núcleo Organizacional y Home Base
- [x] Login y gestión de sesión + Roles y Policies base
- [x] Catálogos iniciales (Áreas, Puestos, Salas, Vehículos, Días Festivos)
- [x] Equipos de abogados (fuente única de verdad)
- [x] Home: Directorio y Mapa Jerárquico interactivo
- [x] Home: Frases Motivacionales (widget diario + CRUD admin)
- [x] Centro de Notificaciones base

## Etapa 2 — Core Operativo: Agenda, Recepción y Kiosco
- [x] Agenda: Alta de citas con validación de empalmes por Sala y Equipo/Abogado
- [x] Agenda: Vistas (Citas de hoy, Activas, Canceladas con motivo, Calendario)
- [x] Recepción: Captura de llamadas entrantes y apartado de Notas
- [x] Recepción: Ruleta inteligente (Round-Robin ponderado por disponibilidad y carga)
- [x] Pantalla Kiosco (`/pantalla-sala`): Publicidad + llamado de citas en vivo (Reverb)
- [x] Cuestionario de experiencia en sala (enlace / QR único por cita sin login)

## Etapa 3 — Comunicación y Talento
- [x] Chat interno en tiempo real (canales por equipo + mensajes directos con Reverb)
- [x] Empleado del Mes (votación mensual, máx. 3 votos, bloqueo mismo equipo, historial)

## Etapa 4 — Operaciones y RRHH
- [x] Solicitud de Vacaciones y Permisos (saldo, traslapes, aprobación jerárquica, aviso en Agenda)
- [x] Solicitud y Comprobación de Viáticos (flujo completo + subida de facturas PDF/XML)
- [x] Disposición de Autos / Flotilla (reservas sin empalmes, check-in/out km y gasolina)

## Etapa 5 — Documentos, Analítica y Despliegue
- [x] Repositorio documental (carpetas, permisos por equipo, búsqueda, vista previa, versiones)
- [x] Reportes: Importador CSV/Excel en cola + gráficas y tablas
- [x] Reportes: Métricas en vivo desde BD + exportación a PDF y Excel
- [x] Pruebas de integración finales y checklist de producción

## Etapa 6 — Rediseño UI/UX y Design System (Corporativo / Legal)
> Plan detallado en [UI_UX_PLAN.md](UI_UX_PLAN.md). Paleta: Azul marino + Pizarra + Acento dorado/ámbar.
- [x] Fase 1: Fundamentos, tokens CSS, UI kit (`shadcn/ui` + `lucide-react` + `sonner`) y migración de componentes compartidos
- [x] Fase 2: Shell global (`AppLayout`), `Login` institucional y `Home` como Dashboard operativo por rol
- [x] Fase 3: Módulos Core Operativos (Agenda, Recepción y Comunicación)
- [x] Fase 4: RRHH, Flotilla, Documentos, Directorio, Administración y Reportes (con gráficas)
- [x] Fase 5: Vistas Públicas (`KioskScreen`, `Survey` QR) y pulido final responsive/accesibilidad

## Etapa 7 — Módulo Mi Equipo (Gantt, Proyectos y Metas)
- [x] Dominio `Proyectos`: migraciones, modelos (`TeamProject`, `TeamTask`, `TeamMilestone`), enums y policy por rol/equipo
- [x] Backend `/mi-equipo`: CRUD de proyectos, actividades y hitos, actualización rápida de progreso y cruce con vacaciones aprobadas
- [x] Frontend `/mi-equipo`: cronograma Gantt interactivo (Semana/Mes/Trimestre), vista lista/mis tareas, resumen de metas y enlace en navegación
- [x] Pruebas automatizadas Pest para permisos, cálculo de avance y notificaciones de asignación

## Etapa 8 — Módulo Cartera de Clientes (VIP y Felicitaciones)
- [x] Dominio `Clientes`: migración `clients`, enums (`ClientTier`, `ClientType`), modelo `Client` y `ClientPolicy`
- [x] Backend `/clientes`: CRUD de cartera, filtro por equipo/nivel/búsqueda, próximas felicitaciones (15 días) y marca de felicitado en el año
- [x] Frontend `/clientes`: panel de próximas felicitaciones, tarjetas/tabla con badges VIP dorados, preferencias de trato y enlace en Operación
- [x] Pruebas automatizadas Pest para visibilidad por rol/equipo, creación/edición y registro de felicitación

## Etapa 9 — Integración Inteligente, Proactividad y Analítica Avanzada
> Plan detallado en [INTEGRATION_PLAN.md](INTEGRATION_PLAN.md).
- [x] Fase 1: Conexión Clientes VIP ↔ Agenda y Recepción + Historial 360° en Clientes
- [x] Fase 2: Home Dashboard operativo en vivo según rol (citas, tareas, aprobaciones y felicitaciones)
- [x] Fase 3: Buscador Global (`Ctrl+K`) y comando diario de recordatorios (`intranet:daily-reminders`)
- [x] Fase 4: Métricas de Proyectos/Clientes en Reportes, trazabilidad en Auditoría y pruebas Pest
