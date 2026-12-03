# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime. Desarrollo por pasos numerados incrementales (FIX n).
- UI de la app en inglés; comunicación con el usuario en español.
- Los mensajes del usuario suelen llegar cortados (líneas ocultas); pedir reenvío de requisitos faltantes.

## Brand personality & voice

- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Diseño establecido que debe preservarse sin alterar colores, tipografía (Space Mono Bold en nombres de canciones), tamaños de cajas ni estructura.
- **Menú inferior simplificado**: Lib y Catalog ocultadas del bundle (no borradas del código); pestañas visibles: Search (nueva, clonada del estilo original), Rehearsal, Setlist, Mon, Com, Set. Nunca modificar el bundle original.
- **Search es la única pestaña de búsqueda**: texto, artista o género (género por RSS, orden por Deezer rank); prohibido otro buscador.
- Pestaña activa del menú se marca con la clase `text-[#ff3b30]` (no estilo inline); usar esa clase para detectarla.
- Rehearsal: filas con portada/título/artista sin rank ni sample; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez.
- Setlist: pestaña vacía muestra "Add songs from Rehearsal"; filas con portada, nombre, artista y botones ↑ / ↓ / ✕.

## Decisions, constraints & rationale

- **Restricción crítica**: no tocar diseño, colores, fuentes; no agregar YouTube, Last.fm ni API keys. Cambios mínimos y quirúrgicos.
- **Archivo de trabajo = `index copy.html`** (base autoritativa, app completa autocontenida); se sincroniza también con `sethit-test.html` vía script de inline.
- **Usar `safeJson`** para todo parseo/procesamiento de JSON.
- **FIX 3 (aplicado, pendiente de verificación por el usuario)**: Lib y Catalog ocultadas del menú; nueva pestaña "Search" clonando el estilo de botón existente (mismo módulo, botón modelo con corrección de selección). El resto del menú intacto.
- **FIX 2**: en resultados el botón es "+ Add to Rehearsal"; agrega a Rehearsal como Not Started (no a Library); si ya está, botón deshabilitado "In Rehearsal". Detección de pestaña activa por clase; código muerto del overlay viejo eliminado.
- **Buscador integrado**: texto gana sobre género; orden por Deezer rank. "All" sin texto combina Pop + Rock + Hip Hop + Country.
- **Fuentes por género**: mayoría vía RSS de Top Songs de iTunes; filtro Alternative acepta variantes de iTunes ("Alternative Rock", "Alternative & Indie", "Indie"); resto coincidencia exacta. Hard Rock = "Hard Rock"; Metal = "Metal" o "Heavy Metal" (iTunes Search por `primaryGenreName`, sin RSS).
- **Rehearsal**: "+ Add version link" (link por canción, "Open version ↗"); X retira a Available conservando estado; "Add to Rehearsal" restaura con ese estado.
- **Setlist**: "Add to Setlist" solo desde estado Ready en Rehearsal; al agregar permanece en Rehearsal como Ready; ✕ regresa a Rehearsal manteniendo Ready; orden con ↑/↓ persistido en base de datos.
- **Stack**: Supabase (Realtime; migraciones de grupos y sesión live en repo).

## Open questions & assumptions

- Mensaje del FIX 3 llegó cortado (3 líneas ocultas tras el punto 3): posibles requisitos pendientes de reaplicar.
- Pendiente de prueba por el usuario: menú sin Lib/Catalog, pestaña Search (ícono/posición correctos), flujo completo Catalog→Rehearsal→Setlist con persistencia, y Hard Rock/Metal vía `primaryGenreName`.