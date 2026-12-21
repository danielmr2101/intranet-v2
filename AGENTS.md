# Instrucciones del Proyecto para Asistentes IA (AGENTS.md)

Antes de planificar o escribir código en este repositorio:

1. **Lee la documentación viva:** Consulta `docs/PLAN.md`, `docs/ROADMAP.md` y `docs/DECISIONS.md` para ubicarte en la etapa actual y respetar las decisiones tomadas.
2. **Respeta la arquitectura modular:** Coloca la lógica de negocio dentro de `app/Domains/<Dominio>/` (Models, Actions, Services, Policies, Events) y mantén los Controladores delgados.
3. **Actualiza el Roadmap:** Al completar cualquier tarea o submódulo, marca el checkbox correspondiente en `docs/ROADMAP.md`.
4. **Calidad y pruebas:** Escribe pruebas automatizadas para reglas críticas de negocio (empalmes de salas/autos, regla de votación de empleado del mes, ruleta de recepción, aprobaciones jerárquicas).
5. **Idioma:** La interfaz de usuario y la documentación del proyecto están en español; los nombres de clases, tablas y variables técnicas van en inglés.
