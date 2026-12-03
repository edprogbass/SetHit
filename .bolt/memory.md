# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime. Desarrollo por pasos numerados incrementales.
- Búsqueda de canciones prevista: iTunes (identidad + sample 30s) + Deezer rank (orden descendente por popularidad). Sin YouTube, sin Last.fm, sin API keys.
- UI de la app en inglés.

## Brand personality & voice

- Comunicación con el usuario en español; UI de la app en inglés.
- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- Diseño establecido que debe preservarse sin alterar colores, tipografía (Space Mono Bold en nombres de canciones), tamaños de cajas ni estructura.
- Header de Search (plan): barra SetHit (icono 3 líneas blancas en cuadro rojo + "Set" blanco / "Hit" rojo + tagline "Play only hits"), nombre del grupo en grande + "Let's find the song people love most".
- Bottom nav (plan): Search 🔍, Rehearsal, Setlist, Mon, Com, Set. Library y Catalog fuera de la nav (Library/Saved se conserva como datos/función).
- Rehearsal: filas con portada/título/artista SIN rank ni sample; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez; sección "Available from Library / Setlist — tap to add".
- Setlist (Paso 2, implementado): pestaña vacía muestra "Add songs from Rehearsal"; filas con portada, nombre (Space Mono Bold), artista y botones ↑ / ↓ / ✕; ↑/↓ deshabilitados en extremos; el orden persiste al cambiar de pestaña.

## Decisions, constraints & rationale

- **Restricción crítica (reafirmada en punto 7)**: no tocar Search, género, Rehearsal, Mon, Com, Set, diseño, colores, fuentes; no agregar YouTube, Last.fm ni API keys. Cambios mínimos y quirúrgicos ("NO TOQUES NADA MÁS").
- **Usar `safeJson`** para parseo/procesamiento de JSON (regla del punto 7).
- **Base autoritativa = código real del usuario**. `index copy.html` (versión válida completa; el `index.html` viejo en GitHub es solo wrapper de Netlify, ignorar). `sethit-test.html` es archivo de trabajo/pruebas, se regenera tras cada fix.
- **Paso 1 (Search + Rehearsal) implementado/acordado**:
  - "+ Add" en Search envía a Rehearsal como "Not Started"; queda en pool Available; si ya está, botón "✓ In Rehearsal" deshabilitado.
  - Rehearsal: "+ Add version link" (link por canción, "Open version ↗"); X retira a Available conservando estado; "Add to Rehearsal" restaura con ese estado.
- **Paso 2 (Setlist) implementado según especificación completa**:
  - Setlist inicia vacía con texto "Add songs from Rehearsal".
  - Solo canciones en Rehearsal con estado **Ready** tienen botón "Add to Setlist" (Not Started y Learning no).
  - Al agregar, la canción permanece en Rehearsal en estado Ready; ✕ en Setlist la retira de la lista sin cambiar su estado en Rehearsal.
  - Persistencia en base de datos: dos campos nuevos (pertenencia y orden de Setlist), creados y verificados.
- **Regla de prioridad texto > género**: con texto en el buscador, el filtro de género se ignora por completo. El género solo filtra con el buscador vacío. Respetar también con entidades `【entity-…】`.
- **Búsqueda por género (fix aplicado en `sethit-test.html`)**: usar el filtro nativo de iTunes `attribute=genreTerm` en lugar de `term=`, que buscaba la palabra en título/artista (causaba "No songs found" para Alternative y Blues). "All" sin texto combina Pop + Rock + Hip Hop + Country.
- **Filtro Alternative**: aceptar variantes de género de iTunes ("Alternative Rock", "Alternative & Indie", "Indie"); los demás géneros mantienen coincidencia exacta.
- **Stack**: Supabase (Realtime; migraciones de grupos y sesión live en repo).

## Open questions & assumptions

- Estructura técnica interna de los HTML (framework/organización) aún por mapear a fondo.
- Contenido/alcance de las pestañas Mon, Com, Set y pasos posteriores sin definir.
- Verificar con el usuario que Alternative y Blues ya devuelven resultados correctamente tras el fix `genreTerm`.
- Posibles desajustes similares de nombres de género iTunes ↔ chips en otros géneros aún por detectar.
- Pendiente de prueba por el usuario del Paso 2: Ready en Rehearsal → Add to Setlist → mover con ↑/↓ → verificar persistencia del orden.