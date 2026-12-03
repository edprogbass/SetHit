# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime.
- UI de la app en inglés; comunicación con el usuario en español.
- Los mensajes del usuario suelen llegar cortados (líneas ocultas); pedir reenvío de requisitos faltantes.

## Brand personality & voice

- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Fondo oscuro, fuente del app; diseño establecido que debe preservarse (colores, tipografía — Space Mono Bold en nombres de canciones —, tamaños, estructura).
- **Archivo pequeño `sethit-app.html`** con Search + Rehearsal + Setlist + Mon. Sin Library vieja, sin Most Views / Most Liked. Com llegará después.
- **Formato**: sin logo grande centrado; solo el logo chico arriba a la izquierda ("SetHit – Play only hits") con el buscador debajo. Sin pestañas de arriba. La única navegación es el **menú inferior: Search, Rehearsal, Setlist**; la app abre directo en Search.
- Pestaña activa del menú se marca con la clase `text-[#ff3b30]` (no estilo inline).
- Search: texto, artista o género (género por RSS, orden por Deezer rank); único buscador. Botón "+ Add to Rehearsal" (Not Started; deshabilitado "In Rehearsal" si ya está). Sin fetch automático al cargar; búsqueda solo al Enter o tap.
- Rehearsal: filas portada/título/artista; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez; "Add version link"; ✕ retira a "Available" conservando estado y "Add to Rehearsal" lo restaura; todo persistido en BD.
- Setlist: vacía muestra "Add songs from Rehearsal"; filas con ↑ / ↓ / ✕; alta solo desde Ready en Rehearsal.
- Mon: muestra monitores por canción/miembro; botón **Clear** junto al título "Monitor" que pone en cero los contadores de todos los miembros en todas las canciones y persiste el cero; visible solo cuando hay canciones en Setlist.

## Decisions, constraints & rationale

- **Restricción crítica**: no reconstruir ni tocar diseño/API keys externas (YouTube, Last.fm); cambios mínimos y quirúrgicos. `index copy.html` y versiones bolt13/bolt14 NO se tocan (se traban al cargar; deprecados).
- No tocar Search, Rehearsal ni Setlist al modificar Mon (aclaración explícita del usuario).
- Cero fetch automático al cargar; efectos en observadores del DOM deben ser idempotentes (lección del fix de "Page Unresponsive").
- Buscador: texto gana sobre género; "All" sin texto combina Pop + Rock + Hip Hop + Country. Fuentes por género vía RSS de iTunes Top Songs; filtro Alternative acepta variantes; Hard Rock = "Hard Rock"; Metal = "Metal"/"Heavy Metal" vía `primaryGenreName` (iTunes Search).
- Setlist: orden con ↑/↓ persistido en BD; mismos datos Supabase que antes.
- Usar `safeJson` para todo parseo de JSON.
- Al editar, cuidar no eliminar por error CSS/elementos adyacentes (lección: se borró el CSS del logo chico junto con el grande y hubo que restaurarlo).

## Open questions & assumptions

- Pendiente de prueba por el usuario: que `sethit-app.html` cargue sin trabarse, que se vea con solo logo chico arriba + menú abajo, y que el flujo Search → Rehearsal → Setlist funcione con persistencia en Supabase.
- Pendiente de validación: comportamiento del botón Clear de Mon (que los ceros se persistan y se reflejen en todos los dispositivos vía Supabase Realtime).