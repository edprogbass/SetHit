# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime. Desarrollo por pasos numerados incrementales (FIX n).
- UI de la app en inglés; comunicación con el usuario en español.

## Brand personality & voice

- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Diseño establecido que debe preservarse sin alterar colores, tipografía (Space Mono Bold en nombres de canciones), tamaños de cajas ni estructura.
- **Menú inferior original (7 pestañas)**: Library, Catalog, Rehearsal, Setlist, Mon, Com, Set — conservado intacto; nunca modificar el bundle original.
- **Search vive únicamente en Catalog** (FIX 1): Library ya no tiene buscador, solo muestra canciones guardadas. Catalog es el único lugar de búsqueda; prohibido agregar otro buscador.
- Pestaña activa del menú se marca con la clase `text-[#ff3b30]` (no estilo inline); usar esa clase para detectarla.
- Rehearsal: filas con portada/título/artista sin rank ni sample; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez.
- Setlist: pestaña vacía muestra "Add songs from Rehearsal"; filas con portada, nombre, artista y botones ↑ / ↓ / ✕.

## Decisions, constraints & rationale

- **Restricción crítica**: no tocar Search, diseño, colores, fuentes; no agregar YouTube, Last.fm ni API keys. Cambios mínimos y quirúrgicos.
- **Archivo de trabajo = `index copy.html`** (base autoritativa, app completa autocontenida); se sincroniza también con `sethit-test.html` vía script de inline.
- **Usar `safeJson`** para todo parseo/procesamiento de JSON.
- **FIX 1 completado**: buscador viejo de Library eliminado; solo un buscador, en Catalog.
- **FIX 2 completado**: en resultados de Catalog el botón es "+ Add to Rehearsal"; agrega a Rehearsal como Not Started (no a Library); si ya está, botón deshabilitado "In Rehearsal".
- **FIX 2 previo (banner/pestaña activa)**: banner de Search en Catalog, detección de pestaña activa por clase, código muerto del ciclo de vida viejo del overlay eliminado; JS inline verificado parseando sin errores.
- **Buscador integrado**: texto gana sobre género; orden por Deezer rank. "All" sin texto combina Pop + Rock + Hip Hop + Country.
- **Fuentes por género**: mayoría vía RSS de Top Songs de iTunes; filtro Alternative acepta variantes de iTunes ("Alternative Rock", "Alternative & Indie", "Indie"); resto coincidencia exacta. Hard Rock = "Hard Rock"; Metal = "Metal" o "Heavy Metal" (iTunes Search por `primaryGenreName`, sin RSS).
- **Rehearsal**: "+ Add version link" (link por canción, "Open version ↗"); X retira a Available conservando estado; "Add to Rehearsal" restaura con ese estado.
- **Setlist**: "Add to Setlist" solo desde estado Ready en Rehearsal; al agregar permanece en Rehearsal como Ready; ✕ regresa a Rehearsal manteniendo Ready; orden con ↑/↓ persistido en base de datos.
- **Stack**: Supabase (Realtime; migraciones de grupos y sesión live en repo).

## Open questions & assumptions

- Pendiente de prueba por el usuario: flujo Catalog → buscar → "+ Add to Rehearsal" (Not Started) → Ready → Add to Setlist → mover con ↑/↓ → persistencia del orden; y Hard Rock/Metal vía `primaryGenreName`.