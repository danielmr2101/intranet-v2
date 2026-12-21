# Roadmap de Desarrollo — Intranet v2

> Actualiza este archivo marcando `[x]` conforme se completen los módulos y haz commit de cada avance.

## Etapa 0 — Fundación e Infraestructura
- [x] Crear proyecto base Laravel + Inertia + React + TypeScript + Tailwind
- [x] Configurar entorno Docker (`Dockerfile`, `compose.yaml`, Nginx, PostgreSQL, Redis)
- [x] Inicializar repositorio Git y documentación viva (`docs/`, `AGENTS.md`)
- [ ] Verificar contenedores Docker arriba y migraciones corriendo en PostgreSQL
- [ ] Configurar Layout base responsive + PWA manifest + Pest PHP

## Etapa 1 — Núcleo Organizacional y Home Base
- [ ] Login y gestión de sesión + Roles y Policies base
- [ ] Catálogos iniciales (Áreas, Puestos, Salas, Vehículos, Días Festivos)
- [ ] Equipos de abogados (fuente única de verdad)
- [ ] Home: Directorio y Mapa Jerárquico interactivo
- [ ] Home: Frases Motivacionales (widget diario + CRUD admin)
- [ ] Centro de Notificaciones base

## Etapa 2 — Core Operativo: Agenda, Recepción y Kiosco
- [ ] Agenda: Alta de citas con validación de empalmes por Sala y Equipo/Abogado
- [ ] Agenda: Vistas (Citas de hoy, Activas, Canceladas con motivo, Calendario)
- [ ] Recepción: Captura de llamadas entrantes y apartado de Notas
- [ ] Recepción: Ruleta inteligente (Round-Robin ponderado por disponibilidad y carga)
- [ ] Pantalla Kiosco (`/pantalla-sala`): Publicidad + llamado de citas en vivo (Reverb)
- [ ] Cuestionario de experiencia en sala (enlace / QR único por cita sin login)

## Etapa 3 — Comunicación y Talento
- [ ] Chat interno en tiempo real (canales por equipo + mensajes directos con Reverb)
- [ ] Empleado del Mes (votación mensual, máx. 3 votos, bloqueo mismo equipo, historial)

## Etapa 4 — Operaciones y RRHH
- [ ] Solicitud de Vacaciones y Permisos (saldo, traslapes, aprobación jerárquica, aviso en Agenda)
- [ ] Solicitud y Comprobación de Viáticos (flujo completo + subida de facturas PDF/XML)
- [ ] Disposición de Autos / Flotilla (reservas sin empalmes, check-in/out km y gasolina)

## Etapa 5 — Documentos, Analítica y Despliegue
- [ ] Repositorio documental (carpetas, permisos por equipo, búsqueda, vista previa, versiones)
- [ ] Reportes: Importador CSV/Excel en cola + gráficas y tablas
- [ ] Reportes: Métricas en vivo desde BD + exportación a PDF y Excel
- [ ] Pruebas de integración finales y checklist de producción
