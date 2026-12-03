# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime. Desarrollo por pasos numerados incrementales (FIX n).
- UI de la app en inglés; comunicación con el usuario en español.

## Brand personality & voice

- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Diseño establecido que debe preservarse sin alterar colores, tipografía (Space Mono Bold en nombres de canciones), tamaños de cajas ni estructura.
- **Menú inferior original (7 pestañas)**: Library, Catalog, Rehearsal, Setlist, Mon, Com, Set — conservado intacto; nunca modificar el bundle original. Search vive **dentro de Library**: banner "Search songs — find the hits" arriba de la lista que abre pantalla completa con pestañas Search / Rehearsal / Setlist y botón ← para volver sin cerrar nada.
- Pestaña activa del menú se marca con la clase `text-[#ff3b30]` (no estilo inline); usar esa clase para detectarla.
- Rehearsal: filas con portada/título/artista sin rank ni sample; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez.
- Setlist: pestaña vacía muestra "Add songs from Rehearsal"; filas con portada, nombre, artista y botones ↑ / ↓ / ✕.

## Decisions, constraints & rationale

- **Restricción crítica**: no tocar Search, diseño, colores, fuentes; no agregar YouTube, Last.fm ni API keys. Cambios mínimos y quirúrgicos.
- **Archivo de trabajo = `index copy.html`** (base autoritativa, app completa autocontenida); se sincroniza también con `sethit-test.html` vía script de inline.
- **Usar `safeJson`** para todo parseo/procesamiento de JSON.
- **Buscador integrado**: texto gana sobre género; orden por Deezer rank; "+ Add" envía directo a Rehearsal como "Not Started"; si ya está, botón "✓ In Rehearsal" deshabilitado. "All" sin texto combina Pop + Rock + Hip Hop + Country.
- **Fuentes por género**: mayoría vía RSS de Top Songs de iTunes; filtro Alternative acepta variantes de iTunes ("Alternative Rock", "Alternative & Indie", "Indie"); resto coincidencia exacta. Hard Rock = "Hard Rock"; Metal = "Metal" o "Heavy Metal" (iTunes Search por `primaryGenreName`, sin RSS).
- **Rehearsal**: "+ Add version link" (link por canción, "Open version ↗"); X retira a Available conservando estado; "Add to Rehearsal" restaura con ese estado.
- **Setlist**: "Add to Setlist" solo desde estado Ready en Rehearsal; al agregar permanece en Rehearsal como Ready; ✕ regresa a Rehearsal manteniendo Ready; orden con ↑/↓ persistido en base de datos.
- **FIX 2 completado**: banner de Search en Library, detección de pestaña activa por clase, código muerto del ciclo de vida viejo del overlay eliminado; JS inline verificado parseando sin errores.
- **Stack**: Supabase (Realtime; migraciones de grupos y sesión live en repo).

## Open questions & assumptions

- Pendiente de prueba por el usuario: flujo Library → banner Search → agregar a Rehearsal → Ready → Add to Setlist → mover con ↑/↓ → persistencia del orden; y Hard Rock/Metal vía `primaryGenreName`.