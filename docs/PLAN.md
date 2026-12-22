# Intranet v2 — Plan Maestro de Arquitectura

> Este documento es la fuente única de verdad de la arquitectura, jerarquía de usuarios y módulos de **Intranet v2**.

## 1. Arquitectura Técnica

- **Patrón:** Monolito Modular en Laravel + Inertia.js (SPA sin duplicar API).
- **Backend:** PHP 8.3+ / Laravel 13, Laravel Reverb (WebSockets), Colas con Redis, Laravel Pint, Pest PHP.
- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4 + soporte PWA.
- **Base de Datos y Caché:** PostgreSQL 16 + Redis 7 (en Docker).
- **Almacenamiento:** Storage privado local en desarrollo / compatible S3 en producción.

### Estructura Modular (`app/Domains/`)
Cada dominio encapsula sus propios Modelos, Actions/Services, Policies, Events y Requests:
- `Core`: Usuarios, Equipos, Roles, Notificaciones, Catálogos, Auditoría.
- `Agenda`: Citas, Salas, Validación de empalmes.
- `Recepcion`: Llamadas entrantes, Ruleta Round-Robin ponderada, Notas, Pantalla Kiosco/Publicidad, Cuestionario QR.
- `Comunicacion`: Chat en tiempo real, Frases motivacionales, Empleado del mes.
- `OperacionesRRHH`: Vacaciones y permisos, Viáticos y comprobación, Disposición de autos (flotilla).
- `Documentos`: Repositorio documental con carpetas, permisos y versionado.
- `Reportes`: Importación CSV/Excel, métricas en vivo, exportación PDF/Excel.
- `Proyectos`: Gestión de proyectos, actividades, metas/hitos y cronograma Gantt por equipo (`Mi Equipo`).
- `Clientes`: Cartera de clientes, nivel de trato (`VIP`, `Corporativo`, etc.), preferencias de atención y recordatorios de cumpleaños/aniversarios.

---

## 2. Jerarquía de Usuarios y Roles

1. **Super Admin / Dirección:** Control total, catálogos, roles, auditoría, reportes globales y publicidad de pantalla.
2. **RRHH / Administración:** Directorio, organigrama, frases, empleado del mes, segunda aprobación de vacaciones, viáticos y control de flotilla.
3. **Abogado Líder (Jefe de Equipo):** Agenda de su equipo, primera aprobación de vacaciones/permisos/viáticos de su equipo, métricas de satisfacción.
4. **Colaborador / Equipo Legal:** Agenda propia y de equipo, chat, repositorio, votación de empleado del mes, solicitud de vacaciones, viáticos y autos.
5. **Recepción:** Captura de llamadas, ruleta inteligente, notas, control de estado de citas (`En recepción` → `En sala`), pantalla de espera.
6. **Público (Sin Login):** Cuestionario de experiencia vía QR/token único y vista Kiosco de sala de espera.

---

## 3. Etapas de Desarrollo

- **Etapa 0:** Fundación, Docker, Laravel + Inertia + React + TypeScript, Git y documentación viva.
- **Etapa 1:** Login, Roles, Catálogos base, Equipos, Directorio, Mapa Jerárquico y Frases Motivacionales.
- **Etapa 2:** Agenda (Salas, Citas, empalmes), Recepción (Ruleta, Notas), Pantalla Kiosco (Publicidad + Anuncio en vivo) y Cuestionario QR.
- **Etapa 3:** Chat en tiempo real (Reverb) y Empleado del Mes (regla de máximo 3 votos y no votar por tu propio equipo).
- **Etapa 4:** Vacaciones/Permisos, Viáticos y Disposición de Autos.
- **Etapa 5:** Repositorio con versiones, Reportes (CSV + gráficas en vivo + PDF/Excel) y pulido final.
- **Etapa 6:** Rediseño UI/UX y Design System corporativo (`shadcn/ui` + `lucide-react` + `recharts`).
- **Etapa 7:** Módulo **Mi Equipo** — Proyectos, actividades, hitos/metas y cronograma Gantt por equipo con cruce de vacaciones.
- **Etapa 8:** Módulo **Cartera de Clientes** — Ficha de clientes, nivel VIP, preferencias de trato especial y alertas de cumpleaños/aniversarios.
- **Etapa 9:** **Integración Inteligente** — Conexión Clientes ↔ Agenda/Recepción, Home operativo en vivo, buscador global `Ctrl+K`, recordatorios programados y analítica unificada.
