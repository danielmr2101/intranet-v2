# Intranet v2

Plataforma interna modular construida con **Laravel 13 + Inertia.js + React (TypeScript) + Tailwind CSS + Docker**.

## Documentación del Proyecto
- [Plan Maestro y Arquitectura](docs/PLAN.md)
- [Roadmap de Etapas](docs/ROADMAP.md)
- [Decisiones Técnicas (ADR)](docs/DECISIONS.md)
- [Guía para Asistentes IA](AGENTS.md)

## Cómo levantar el entorno con Docker

```bash
# 1. Copiar variables de entorno para Docker (conserva tu APP_KEY si ya existe)
cp .env.docker.example .env

# 2. Construir y levantar los contenedores
docker compose up -d --build

# 3. Generar clave de aplicación y correr migraciones dentro del contenedor
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate
```

- **Aplicación web:** http://localhost:8080
- **Vite (HMR React):** http://localhost:5173
- **PostgreSQL:** `localhost:5432` (`intranet_v2` / `intranet` / `secret`)
- **Redis:** `localhost:6379`
