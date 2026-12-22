# Plan de Rediseño UI/UX y Design System — Intranet v2

> Documento rector para la evolución visual y de experiencia de usuario de **Intranet v2**, manteniendo intacta la arquitectura modular y lógica de negocio existente.

## 1. Identidad Visual y Dirección de Diseño

- **Estilo:** Sobrio corporativo / legal.
- **Paleta de Color:**
  - **Primario (Azul Marino):** `#0F2744` / `#16365D` (autoridad, confianza, acciones principales y sidebar).
  - **Superficies y Neutros (Pizarra):** Escala `slate` (`#F8FAFC` fondo general, `#FFFFFF` tarjetas, `#E2E8F0` bordes finos de `1px`, `#0F172A` texto principal).
  - **Acento (Dorado / Ámbar):** `#C89B3C` / `#D97706` (badges destacados, indicadores de prioridad, detalles institucionales y empleado del mes).
  - **Semánticos:** Éxito (`emerald`), Advertencia (`amber`), Error/Destructivo (`rose`/`red`), Información (`sky`/`blue`).
- **Tipografía:** `Instrument Sans` / `Inter` para interfaz, con jerarquía clara de encabezados, pesos semibold y `tabular-nums` en tablas, montos y métricas.
- **Principios UX:**
  - Bordes finos y contraste limpio en lugar de sombras pesadas.
  - Estados consistentes: `Skeleton` en cargas, *Empty States* con icono y acción clara, `focus-visible` accesible.
  - Retroalimentación inmediata mediante `Sonner` (toasts) y diálogos accesibles.

---

## 2. Stack de UI Kit Seleccionado

- **Componentes Base (`shadcn/ui` + Radix Primitives):** Copiados localmente en `resources/js/Components/ui/` para control total, compatibilidad nativa con **React 19 + TypeScript + Tailwind CSS v4**, sin lock-in.
- **Iconografía:** `lucide-react` (iconos consistentes y ligeros en navegación, botones, estados y tablas).
- **Notificaciones Toast:** `sonner`.
- **Utilidades:** `clsx`, `tailwind-merge`, `class-variance-authority`.
- **Complementos por módulo:** `cmdk` (buscador rápido `Ctrl+K` en layout) y `recharts` (gráficas interactivas en Reportes).

---

## 3. Fases de Implementación

### Fase 1 — Fundamentos y Design System
- Instalar `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `sonner` y primitivos Radix necesarios.
- Definir tokens semánticos corporativos (azul marino, pizarra, dorado/ámbar) en `resources/css/app.css` (`@theme`) y crear helper `resources/js/lib/utils.ts` (`cn()`).
- Construir componentes base en `resources/js/Components/ui/`: `Button`, `Card`, `Badge`, `Input`, `Label`, `Select`, `Textarea`, `Dialog`, `DropdownMenu`, `Tabs`, `Table`, `Avatar`, `Skeleton`.
- Migrar `ConfirmModal`, `Pagination` y `ToastContainer` sobre los nuevos componentes base.

### Fase 2 — Shell Global, Login y Home Dashboard
- Rediseñar `AppLayout.tsx`: sidebar corporativo azul marino con iconos `lucide-react`, grupos claros, opción colapsable en desktop, topbar con breadcrumbs, popover de notificaciones y menú de perfil.
- Rediseñar `Auth/Login.tsx` con presentación institucional sobria.
- Transformar `Home.tsx` en un Dashboard operativo por rol (resumen de citas del día, aprobaciones pendientes, frase del día y accesos rápidos reales).

### Fase 3 — Módulos Core Operativos
- **Agenda (`Agenda/Index.tsx`):** Tabs estilizados, badges de estado (`En recepción`, `En sala`, `Cancelada`), modales accesibles y vista de calendario más legible.
- **Recepción (`Recepcion/Index.tsx`, `Recepcion/KioskAds.tsx`):** Layout de 2 columnas para llamadas/notas y ruleta Round-Robin con feedback visual claro.
- **Comunicación (`Chat/Index.tsx`, `ChatWidget.tsx`, `EmployeeOfMonth/Index.tsx`, `Quotes/Index.tsx`):** Burbujas y presencia mejoradas, tarjetas de votación con acento dorado.

### Fase 4 — RRHH, Documentos, Directorio y Reportes
- **Operaciones RRHH (`Leaves`, `Expenses`, `Fleet`):** Timeline visual de aprobaciones jerárquicas, tarjetas de saldo y carga de facturas XML/PDF mejorada.
- **Documentos (`Documentos/Index.tsx`):** Explorador de carpetas con iconos por tipo de archivo y modal/drawer de versiones.
- **Directorio y Core (`Directory`, `Teams`, `Catalogs`, `Users`, `Audit`, `Profile`):** Tarjetas con avatares/iniciales, mapa jerárquico estilizado y tablas administrativas uniformes.
- **Reportes (`Reportes/Index.tsx`):** Tarjetas KPI, gráficas interactivas con `recharts` y acciones de exportación claras.

### Fase 5 — Vistas Públicas y Pulido Final
- **Pantalla Kiosco (`Public/KioskScreen.tsx`):** Alto contraste para TV/sala de espera, anuncio en vivo destacado y reloj institucional.
- **Cuestionario QR (`Public/Survey.tsx`):** Experiencia mobile-first fluida.
- Verificación responsive, accesibilidad, `npm run build` y suite de pruebas Pest.
