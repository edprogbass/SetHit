# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime. Desarrollo por pasos numerados incrementales.
- Búsqueda de canciones prevista: iTunes (identidad + sample 30s) + Deezer rank (orden descendente por popularidad). Sin YouTube, sin Last.fm, sin API keys.
- UI de la app en inglés.

## Brand personality & voice

- Comunicación con el usuario en español; UI de la app en inglés.
- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Existe un diseño establecido que debe preservarse sin alterar colores, tipografía (Space Mono Bold en nombres de canciones), tamaños de cajas ni estructura.
- Header de Search (plan): barra SetHit (icono 3 líneas blancas en cuadro rojo + "Set" blanco / "Hit" rojo + tagline "Play only hits"), nombre del grupo en grande + "Let's find the song people love most".
- Bottom nav (plan): Search 🔍, Rehearsal, Setlist, Mon, Com, Set. Library y Catalog fuera de la nav (Library/Saved se conserva como datos/función).
- Rehearsal (plan): filas con portada/título/artista SIN rank ni sample; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez; sección "Available from Library / Setlist — tap to add".

## Decisions, constraints & rationale

- **Restricción crítica**: no romper el diseño actual ni tocar Library, Setlist, Venue, Community, Settings, ni datos guardados.
- **Base autoritativa = código real del usuario**. `index copy.html` (subido por el usuario) es la versión válida y completa de su app; el `index.html` viejo en GitHub es solo el wrapper de Netlify y debe ignorarse. No reconstruir desde cero.
- Verificación de `index copy.html`: contiene la app completa (Library, Setlist, Venue, Community, Settings intactos) pero **NO** incluye las funciones nuevas del Paso 1 (sin iTunes/Deezer search, sin pestaña Rehearsal, sin estados).
- Propuesto al usuario: implementar el Paso 1 (buscador, pestaña Search, Rehearsal con 3 estados) **sobre** `index copy.html`, añadiendo sin alterar lo existente. Pendiente confirmación del usuario ("adelante con la 2").
- **Stack confirmado**: Supabase (Realtime; migraciones de grupos y sesión live existen en el repo; no hay código fuente de la app en el repo).
- **Paso 1 (Search + Rehearsal) — comportamiento acordado**:
  - "+ Add" en Search envía a Rehearsal como "Not Started"; la canción también queda en pool Available; si ya está, botón "✓ In Rehearsal" deshabilitado.
  - Rehearsal: "+ Add version link" (prompt, guarda link por canción, muestra "Open version ↗"); X retira la canción a Available conservando su estado; "Add to Rehearsal" la restaura con ese estado.
  - Test de aceptación: "photograph" → orden por popularidad → + Add → Rehearsal "Not Started" → Learning → X → Available con Learning → re-añadir conserva Learning.

## Open questions & assumptions

- Pendiente confirmación del usuario para implementar el Paso 1 sobre `index copy.html` (opción 2 propuesta).
- Estructura técnica interna de `index copy.html` (framework/organización) aún por mapear al comenzar el trabajo.
- Contenido/alcance de las pestañas Mon, Com, Set y pasos posteriores sin definir.