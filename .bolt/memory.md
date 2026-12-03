# Project memory

## Product intent & audience

- **SetHit**: app musical con grupos y sincronización en tiempo real vía Supabase Realtime. El desarrollo avanza por pasos numerados incrementales.
- Funcionalidad de búsqueda de canciones ya operativa: iTunes (identidad + sample 30s) + Deezer rank (popularidad, orden descendente por rank). Sin YouTube, sin Last.fm, sin API keys.
- Inglés como idioma de la UI de la app.

## Brand personality & voice

- Comunicación con el usuario en español; UI de la app en inglés.
- Tono directo y colaborativo; instrucciones técnicas precisas.

## Visual design & UX direction

- **No construir desde cero**: existe un diseño establecido que debe preservarse sin alterar colores, tipografía (Space Mono Bold en nombres de canciones) ni tamaños de cajas.
- El `index.html` en GitHub es solo un **wrapper de vista previa** (guardado desde Netlify), no el código real del proyecto.
- Header de Search: barra SetHit (icono 3 líneas blancas en cuadro rojo + "Set" blanco / "Hit" rojo + tagline "Play only hits"), debajo el nombre del grupo en grande (del registro del usuario) + "Let's find the song people love most".
- Bottom nav (nuevo plan): pestañas Search 🔍, Rehearsal, Setlist, Mon, Com, Set. Library y Catalog se eliminan de la nav (Library/Saved se conserva como datos/función, no como pestaña).
- Rehearsal: filas con portada/título/artista SIN rank ni sample; 3 estados con colores Not Started (blanco) / Learning (amarillo) / Ready (verde), uno activo a la vez; sección inferior "Available from Library / Setlist — tap to add".

## Decisions, constraints & rationale

- **Restricción crítica**: no romper el diseño actual ni tocar Library, Setlist, Venue, Community, Settings, ni datos guardados.
- **Flujo de trabajo / base del proyecto**: la base autoritativa es el código real del usuario (nunca reconstruir ni asumir código a partir del wrapper de GitHub).
  - Intento previo: usuario pidió descargar la app desde `https://gleeful-paletas-6abd0c.netlify.app`; la descarga falló porque el sitio Netlify está protegido por login (redirect a `app.netlify.com/edge-access`). No se tocó nada del proyecto.
  - Acordado: usuario hará público el sitio en Netlify (Site configuration → Access control) o, preferiblemente, pegará el archivo real vía Code view / chatbox.
- **Stack confirmado**: Supabase (Realtime; migraciones de grupos y sesión live existen en el repo; no hay aún código fuente de la app en el repo).
- **Paso actual (Search + Rehearsal)**:
  - Botón "+ Add" en Search envía directo a Rehearsal con estado "Not Started" (ya no a Saved); la canción también queda en pool Available; si ya está, botón "✓ In Rehearsal" deshabilitado.
  - Rehearsal: "+ Add version link" (prompt, guarda link por canción, muestra "Open version ↗"); botón X retira la canción a Available conservando su estado guardado; "Add to Rehearsal" la restaura con ese mismo estado.
  - Test de aceptación: buscar "photograph" → ordenada por popularidad → + Add → aparece en Rehearsal "Not Started" → Learning → X → baja a Available con Learning → volver a añadir conserva Learning.

## Open questions & assumptions

- El código real de la app sigue pendiente: la URL de Netlify está protegida por acceso y aún no se ha entregado el archivo. Pendiente confirmar si el usuario hace el sitio público o pega el código directamente.
- Estructura técnica completa del app (framework, organización de archivos) desconocida hasta recibir el código.
- Contenido/alcance de las pestañas Mon, Com, Set y de pasos posteriores aún no definidos.