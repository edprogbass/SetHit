# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime.
- UI de la app en inglés; comunicación con el usuario en español.
- Los mensajes del usuario suelen llegar cortados (líneas ocultas); pedir reenvío de requisitos faltantes.

## Brand personality & voice

- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Fondo oscuro, fuente del app; diseño establecido que debe preservarse (colores, tipografía — Space Mono Bold en nombres de canciones —, tamaños, estructura).
- **Archivo pequeño `sethit-app.html`** con Search + Rehearsal + Setlist + Mon + Com + Set. Sin Library vieja, sin Most Views / Most Liked.
- **Formato**: sin logo grande centrado; solo el logo chico arriba a la izquierda ("SetHit – Play only hits") con el buscador debajo. Sin pestañas de arriba. Navegación única: **menú inferior Search, Rehearsal, Setlist**; abre directo en Search.
- Pestaña activa del menú se marca con la clase `text-[#ff3b30]` (no estilo inline).
- Search: texto, artista o género (género por RSS, orden por Deezer rank); único buscador. Botón "+ Add to Rehearsal" (Not Started; deshabilitado "In Rehearsal" si ya está). Sin fetch automático al cargar; búsqueda solo al Enter o tap.
- Rehearsal: filas portada/título/artista; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez; "Add version link"; ✕ retira a "Available" conservando estado; todo persistido en BD.
- **Rehearsal, cuadro superior**: campo Date (selector), campo Place, botón rojo "Save Rehearsal" y botón "Can't make it" (amarillo). Siempre visible. Fecha/lugar y respuesta persistidos en BD y recargados.
- Setlist: vacía muestra "Add songs from Rehearsal"; filas con ↑ / ↓ / ✕; alta solo desde Ready en Rehearsal.
- **Mon (rediseñado)**: sin monitores por canción; un solo mix global con seis canales — Gtr, Bass, Keys, Vox, Drums, Click — cada uno con contador y botones + / −, y botón **Clear** que pone los seis en cero. Persistido en BD y sincronizado vía Supabase Realtime. Siempre visible.
- **Com**: lista de músicos con filtro por género (Rock, Jazz, Pop, etc.). Si la tabla está vacía, siembra automáticamente 5 músicos de ejemplo (Carlos Ríos, Ana Torres, Martín López, Sofía Vega, Diego Paz; géneros Rock, Jazz, Pop, Blues). Si la descarga falla, los muestra igual en pantalla.
- **Set**: tarjeta con nombre de la banda ("SetHit") y selector de idioma (English / Español). Funciona tras fix (ver decisiones).

## Decisions, constraints & rationale

- **Restricción crítica**: no reconstruir ni tocar diseño/API keys externas (YouTube, Last.fm); cambios mínimos y quirúrgicos. `index copy.html` y versiones bolt13/bolt14 NO se tocan (se traban al cargar; deprecados).
- Patrón de comunicación: "NO TOQUES NADA MÁS" = cambios estrictamente limitados al fix pedido. En cada cambio el usuario reitera: no tocar Search, Rehearsal, Setlist, Mon, Com ni Set.
- Cero fetch automático al cargar; efectos en observadores del DOM deben ser idempotentes (lección del fix de "Page Unresponsive").
- **Fix "Failed to fetch" en Search**: resultados siempre vía iTunes Search directo; Deezer solo aporta rank y su fallo nunca bloquea resultados. Si iTunes falla, mensaje amable "No connection to the music service. Try again.", nunca el error crudo.
- **Fix definitivo vía JSONP**: las llamadas a iTunes (búsqueda por texto, charts de género, lookup de detalle) usan carga por `<script>` con callback en lugar de fetch, evitando el fallo de red recurrente. Deezer sigue solo para rank; si falla se muestran igual los de iTunes sin orden de popularidad.
- Buscador: texto gana sobre género (con texto se ignora el género elegido); "All" sin texto combina Pop + Rock + Hip Hop + Country. Fuentes por género vía RSS de iTunes Top Songs; filtro Alternative acepta variantes; Hard Rock = "Hard Rock"; Metal = "Metal"/"Heavy Metal" vía `primaryGenreName`.
- Setlist: orden con ↑/↓ persistido en BD; mismos datos Supabase.
- Cuadro fecha/lugar: tabla propia en Supabase (migración aplicada). El mix global de Mon también persiste en BD con su propia migración.
- **Fix Com vacío**: la carga de músicos solo se disparaba desde el menú viejo, no desde el menú propio de `sethit-app.html`. Ahora ambas rutas de navegación disparan la carga; datos en Supabase con permisos correctos.
- **Fix pestaña Set rota**: llamaba a una función eliminada en un cambio anterior; reemplazada, ahora Set abre mostrando band name e idioma.
- Usar `safeJson` para todo parseo de JSON.
- Al editar, cuidar no eliminar por error CSS/elementos adyacentes (lección: se borró el CSS del logo chico junto con el grande).

## Open questions & assumptions

- Pendiente de prueba: búsquedas por texto y por género tras el fix JSONP (confirmar que ambas devuelven resultados).
- Pendiente de prueba: flujo del cuadro de Rehearsal (guardar fecha/lugar, recargar, persistencia; estado amarillo de "Can't make it").
- Pendiente de prueba: nuevo Mon global (mover canales con +/−, Clear en cero, persistencia y sincronización entre dispositivos vía Supabase Realtime) y que Search → Rehearsal → Setlist siga funcionando sin regresiones.
- Pendiente de prueba: Com (ver los 5 músicos de ejemplo, filtrado por género).
- Sin definir: alcance completo de Set (por ahora solo band name e idioma; posible expansión futura).