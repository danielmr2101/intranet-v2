# Checklist de Producción — Intranet v2

## 1. Variables de Entorno y Seguridad
- [ ] `APP_ENV=production` y `APP_DEBUG=false`
- [ ] `APP_KEY` única generada (`php artisan key:generate`)
- [ ] `APP_URL` con HTTPS (`https://intranet.tu-despacho.com`)
- [ ] `APP_LOCALE=es` y `APP_FALLBACK_LOCALE=es`
- [ ] `SESSION_SECURE_COOKIE=true`, `SESSION_HTTP_ONLY=true`, `SESSION_DRIVER=redis`
- [ ] `CACHE_STORE=redis` y `QUEUE_CONNECTION=redis`

## 2. Base de Datos y Migraciones
- [ ] PostgreSQL 16 con respaldos automáticos diarios
- [ ] Ejecutar migraciones en despliegue: `php artisan migrate --force`
- [ ] Ejecutar seeders iniciales solo en primer despliegue (`CatalogSeeder`, usuarios base) y cambiar contraseñas por defecto

## 3. Colas, WebSockets (Reverb) y Almacenamiento
- [ ] Worker de colas activo bajo Supervisor/systemd: `php artisan queue:work --sleep=3 --tries=3` (para importaciones CSV de Reportes y notificaciones)
- [ ] Servidor Laravel Reverb configurado detrás de proxy TLS para eventos en vivo (`Chat` y `Pantalla Kiosco`)
- [ ] Almacenamiento privado (`FILESYSTEM_DISK=local` con volumen persistente o `s3` compatible) para facturas PDF/XML de Viáticos y Repositorio Documental

## 4. Compilación y Caché de Producción
- [ ] Compilar assets frontend: `npm ci && npm run build`
- [ ] Optimizar Laravel:
  - `php artisan config:cache`
  - `php artisan route:cache`
  - `php artisan view:cache`

## 5. Verificación Pre-Despliegue
- [ ] `./vendor/bin/pint --test` (0 errores de estilo)
- [ ] `./vendor/bin/pest` (100% pruebas pasando)
- [ ] `npx tsc --noEmit` (0 errores de TypeScript)
- [ ] Verificar acceso público sin login a `/pantalla-sala` y `/encuesta/{token}`
