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
- Rehearsal (plan): filas con portada/título/artista SIN rank ni sample; 3 estados Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez; sección "Available from Library / Setlist — tap to add".
- Setlist (Paso 2, plan): pestaña vacía con texto "Add songs from Rehearsal"; canciones agregadas se muestran como filas de canción.

## Decisions, constraints & rationale

- **Restricción crítica**: no romper el diseño actual ni tocar Search, Rehearsal, Library, Venue, Community, Settings, ni datos guardados. Cambios mínimos y quirúrgicos ("NO TOQUES NADA MÁS").
- **Base autoritativa = código real del usuario**. `index copy.html` (versión válida completa; el `index.html` viejo en GitHub es solo wrapper de Netlify, ignorar). `sethit-test.html` es archivo de trabajo/pruebas, se regenera tras cada fix.
- **Paso 1 (Search + Rehearsal) implementado/acordado**:
  - "+ Add" en Search envía a Rehearsal como "Not Started"; queda en pool Available; si ya está, botón "✓ In Rehearsal" deshabilitado.
  - Rehearsal: "+ Add version link" (link por canción, "Open version ↗"); X retira a Available conservando estado; "Add to Rehearsal" restaura con ese estado.
- **Paso 2 (Setlist) — especificación recibida parcialmente; pendiente confirmación del usuario del punto 4 en adelante**:
  - Setlist inicia vacía con texto "Add songs from Rehearsal".
  - Solo canciones en Rehearsal con estado **Ready** tienen botón "Add to Setlist" (Not Started y Learning no).
  - Al agregar a Setlist, la canción permanece en Rehearsal en estado Ready (no se elimina de Rehearsal).
- **Regla de prioridad texto > género**: con texto en el buscador, el filtro de género se ignora por completo. El género solo filtra con el buscador vacío. Respetar también con entidades `【entity-…】`.
- **Búsqueda por género (fix aplicado en `sethit-test.html`)**: usar el filtro nativo de iTunes `attribute=genreTerm` en lugar de `term=`, que buscaba la palabra en título/artista (causaba "No songs found" para Alternative y Blues). "All" sin texto combina Pop + Rock + Hip Hop + Country.
- **Filtro Alternative**: aceptar variantes de género de iTunes ("Alternative Rock", "Alternative & Indie", "Indie"); los demás géneros mantienen coincidencia exacta.
- **Stack**: Supabase (Realtime; migraciones de grupos y sesión live en repo).

## Open questions & assumptions

- Estructura técnica interna de los HTML (framework/organización) aún por mapear a fondo.
- Contenido/alcance de las pestañas Mon, Com, Set y pasos posteriores sin definir.
- **Pendiente**: usuario debe enviar el resto de la especificación del Paso 2 (a partir del punto 4, posiblemente incluye criterios de aceptación) antes de implementar.
- Verificar con el usuario que Alternative y Blues ya devuelven resultados correctamente tras el fix `genreTerm`.
- Posibles desajustes similares de nombres de género iTunes ↔ chips en otros géneros aún por detectar.
`