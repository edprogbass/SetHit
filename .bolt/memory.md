# Project memory

## Product intent & audience

- **SetHit**: aplicación que incluye funcionalidad de grupos y sincronización en tiempo real mediante Supabase Realtime.
- El flujo de trabajo se organiza en pasos ("Paso 1", etc.), donde el Paso 1 corresponde a: grupos + botón/mecánica "Next" sincronizado con Supabase Realtime.

## Brand personality & voice

- Comunicación en español por defecto.
- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- **No construir desde cero**: existe un diseño ya establecido que debe preservarse.
- El `index.html` presente en GitHub es solo un **wrapper de vista previa**, no representa el código real del proyecto.
- Cualquier modificación debe integrarse sobre el código real sin alterar el diseño existente.

## Decisions, constraints & rationale

- **Restricción crítica**: no romper el diseño actual al aplicar nuevos pasos funcionales.
- **Flujo de trabajo**: el usuario proporciona el código real manualmente; no se debe asumir ni reconstruir el código a partir del wrapper de GitHub.
- **Stack confirmado**: Supabase (al menos Realtime).
- Las funcionalidades se aplican de forma incremental por pasos numerados.

## Open questions & assumptions

- Se asume que el código real aún no se ha proporcionado; está pendiente de entrega por parte del usuario.
- Se desconoce la estructura técnica completa del proyecto (framework, organización de archivos, etc.) hasta recibir el código real.
- Pendiente definir el alcance exacto de "grupos" y la mecánica de "Next" una vez se reciba el código.
- No se conoce si hay pasos posteriores al Paso 1 ni su contenido.