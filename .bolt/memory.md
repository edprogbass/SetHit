# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime. Desarrollo por pasos numerados incrementales.
- UI de la app en inglés; comunicación con el usuario en español.

## Brand personality & voice

- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Diseño establecido que debe preservarse sin alterar colores, tipografía (Space Mono Bold en nombres de canciones), tamaños de cajas ni estructura.
- Bottom nav: Search 🔍, Rehearsal, Setlist, Mon, Com, Set. Library/Saved se conserva como datos/función fuera de la nav.
- Rehearsal: filas con portada/título/artista sin rank ni sample; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez.
- Setlist: pestaña vacía muestra "Add songs from Rehearsal"; filas con portada, nombre, artista y botones ↑ / ↓ / ✕.

## Decisions, constraints & rationale

- **Restricción crítica**: no tocar Venue, Community, Settings, Search viejo, diseño, colores, fuentes; no agregar YouTube, Last.fm ni API keys. Cambios mínimos y quirúrgicos. Regla vigente también en pasos 2–5 del plan.
- **Usar `safeJson`** para todo parseo/procesamiento de JSON.
- **Base autoritativa = código real del usuario**. `index copy.html` es ahora la app completa autocontenida (módulo nuevo integrado, CSS incrustado, sin dependencias externas); `sethit-test.html` se mantiene idéntico como archivo de trabajo/pruebas.
- **Buscador nuevo integrado (Paso 2)**: reemplaza al viejo; un solo buscador donde el texto gana sobre el género; géneros vía RSS de Top Songs de iTunes (antes `attribute=genreTerm`, reemplazado); orden por Deezer rank; "+ Add" envía directo a Rehearsal como "Not Started"; si ya está, botón "✓ In Rehearsal" deshabilitado. "All" sin texto combina Pop + Rock + Hip Hop + Country. Filtro Alternative acepta variantes de iTunes ("Alternative Rock", "Alternative & Indie", "Indie"); resto coincidencia exacta.
- **Rehearsal (Paso 3)**: "+ Add version link" (link por canción, "Open version ↗"); X retira a Available conservando estado; "Add to Rehearsal" restaura con ese estado.
- **Setlist (Paso 4)**: "Add to Setlist" solo desde estado Ready en Rehearsal; al agregar permanece en Rehearsal como Ready; ✕ regresa la canción a Rehearsal manteniendo Ready; orden con ↑/↓ (deshabilitados en extremos) y persistido en base de datos (campos de pertenencia y orden, creados y verificados).
- **Stack**: Supabase (Realtime; migraciones de grupos y sesión live en repo).

## Open questions & assumptions

- Estructura técnica interna de los HTML aún por mapear a fondo.
- Contenido/alcance de Mon, Com, Set y pasos posteriores sin definir.
- Verificar que el nuevo buscador por RSS devuelve resultados correctos en todos los géneros (Alternative, Blues antes fallaban con el método viejo).
- Pendiente de prueba por el usuario: buscar → agregar a Rehearsal → Ready → Add to Setlist → mover con ↑/↓ → cambiar de pestaña → verificar persistencia del orden.