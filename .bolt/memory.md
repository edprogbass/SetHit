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

## Decisions, constraints & rationale

- **Restricción crítica**: no romper el diseño actual ni tocar Library, Setlist, Venue, Community, Settings, ni datos guardados. El usuario exige cambios mínimos y quirúrgicos ("NO TOQUES NADA MÁS").
- **Base autoritativa = código real del usuario**. `index copy.html` (versión válida completa; el `index.html` viejo en GitHub es solo wrapper de Netlify, ignorar). Existe también `sethit-test.html` como archivo de trabajo/pruebas que se regenera tras cada fix.
- **Paso 1 (Search + Rehearsal) implementado/acordado**:
  - "+ Add" en Search envía a Rehearsal como "Not Started"; queda en pool Available; si ya está, botón "✓ In Rehearsal" deshabilitado.
  - Rehearsal: "+ Add version link" (guarda link por canción, "Open version ↗"); X retira a Available conservando estado; "Add to Rehearsal" restaura con ese estado.
- **Regla de prioridad texto > género**: si hay texto en el buscador, el filtro de género se ignora por completo y se busca en todos los géneros. El género solo filtra cuando el buscador está vacío. Búsquedas con entidades tipo `【entity-…】` deben respetar esta regla.
- **Filtro Alternative (fix aplicado en `sethit-test.html`)**: iTunes etiqueta el género como "Alternative Rock" (u otras variantes), no "Alternative". La coincidencia exacta dejaba la lista vacía; ahora Alternative acepta variantes ("Alternative Rock", "Alternative & Indie", "Indie"). Los demás géneros mantienen coincidencia exacta (Pop solo Pop, Hard Rock solo Hard Rock).
- **Stack**: Supabase (Realtime; migraciones de grupos y sesión live en repo).

## Open questions & assumptions

- Estructura técnica interna de los HTML (framework/organización) aún por mapear a fondo.
- Contenido/alcance de las pestañas Mon, Com, Set y pasos posteriores sin definir.
- Posibles desajustes similares de nombres de género iTunes ↔ chips en otros géneros aún por detectar.