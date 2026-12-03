# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime.
- UI de la app en inglés; comunicación con el usuario en español.
- Los mensajes del usuario suelen llegar cortados (líneas ocultas); pedir reenvío de requisitos faltantes.

## Brand personality & voice

- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Fondo oscuro, fuente del app; diseño establecido que debe preservarse (colores, tipografía — Space Mono Bold en nombres de canciones —, tamaños, estructura).
- **Nuevo archivo pequeño `sethit-app.html`** con solo Search + Rehearsal + Setlist (menú propio de 3 pestañas con lupa en Search). Sin Library vieja, sin Most Views / Most Liked.
- Pestaña activa del menú se marca con la clase `text-[#ff3b30]` (no estilo inline).
- Search: texto, artista o género (género por RSS, orden por Deezer rank); es el único buscador. Botón "+ Add to Rehearsal" (Not Started; deshabilitado "In Rehearsal" si ya está). Sin fetch automático al cargar; búsqueda solo al Enter o tap.
- Rehearsal: filas portada/título/artista; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde); "Add version link"; X retira a Available conservando estado.
- Setlist: vacía muestra "Add songs from Rehearsal"; filas con botones ↑ / ↓ / ✕; alta solo desde Ready en Rehearsal.

## Decisions, constraints & rationale

- **Restricción crítica**: no reconstruir ni tocar diseño/API keys externas (YouTube, Last.fm); cambios mínimos y quirúrgicos.
- **`index copy.html` y versiones bolt13/bolt14 NO se tocan** (se traban al cargar; deprecados). El archivo activo ahora es **`sethit-app.html`**.
- Cero fetch automático al cargar; efectos en observadores del DOM deben ser idempotentes (lección del fix de "Page Unresponsive").
- Buscador: texto gana sobre género; "All" sin texto combina Pop + Rock + Hip Hop + Country. Fuentes por género vía RSS de iTunes Top Songs; filtro Alternative acepta variantes; Hard Rock = "Hard Rock"; Metal = "Metal"/"Heavy Metal" vía `primaryGenreName` (iTunes Search).
- Setlist: orden con ↑/↓ persistido en base de datos; mismos datos Supabase que antes.
- Usar `safeJson` para todo parseo de JSON.

## Open questions & assumptions

- El último mensaje llegó cortado (2 líneas ocultas tras el punto 3); posibles requisitos pendientes de reaplicar.
- Pendiente de prueba por el usuario: que `sethit-app.html` cargue sin trabarse y que el flujo Search → Rehearsal → Setlist funcione con persistencia en Supabase.