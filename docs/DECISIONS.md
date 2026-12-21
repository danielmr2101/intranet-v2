# Registro de Decisiones Técnicas (ADR)

## ADR-001: Monolito Modular con Laravel + Inertia + React (TypeScript)
- **Contexto:** El equipo domina PHP 8/Laravel y React/Vue. Se busca escalar la arquitectura sin duplicar repositorios ni lógica de validación.
- **Decisión:** Usar Laravel 13 + Inertia.js + React + TypeScript + Tailwind CSS v4, organizando el backend por dominios bajo `app/Domains/`.

## ADR-002: Entorno Dockerizado desde el Día 1
- **Contexto:** Se requiere reproducibilidad, aprendizaje práctico de Docker y separación clara de servicios (PHP-FPM, Nginx, PostgreSQL, Redis, Node/Vite).
- **Decisión:** Usar `Dockerfile` + `compose.yaml` explícitos con servicios independientes.

## ADR-003: Fuente Única de Verdad Organizacional
- **Contexto:** En v1 los equipos de abogados se usaban en Agenda, Organigrama y Empleado del mes.
- **Decisión:** Centralizar `teams` y jerarquía en el dominio `Core` para alimentar Agenda, Ruleta, Mapa Jerárquico, Aprobaciones de RRHH y restricciones de votación.
