# Plan de trabajo — Explorador de Marte (nombre provisional)

> Complementa a [ARCHITECTURE.md](./ARCHITECTURE.md). Fecha de creación: 2026-12-10.
> La fecha límite de la competencia no se conoce todavía (D6). Las fases están ordenadas por
> prioridad: **si el tiempo se acaba, se corta desde abajo y lo anterior sigue siendo presentable.**

## Objetivo

Un sitio visualmente memorable, minimalista y con color, que use datos reales de NASA y que tenga
al menos una interacción que no se vea en otros proyectos ("Tu día en Marte").

## Criterio de éxito (para jurado y demo)

1. Primera impresión fuerte en los primeros 5 segundos (titular, foto real, índice "Hoy").
2. Datos reales y vivos: la galería muestra fotos del sol más reciente.
3. Una interacción memorable (`/my-sol`).
4. Si una API de NASA falla el día de la demo, solo esa sección muestra "no disponible" (D10).
5. Rápido, accesible y responsive.

## Fases

### Fase 0 — Preparación (media jornada)
- [x] Leer la doc de Next 16.5 (está en `node_modules/next/dist/docs/` tras `npm install`) sobre `"use cache"`, `cacheLife`, `cacheTag`, Route Handlers.
- [x] Resolver la sintaxis de filtros del feed (sol, cámara) y comprobar CORS. Anotar el resultado
      en `ARCHITECTURE.md` §3. → `&sol=N` funciona; cámara se filtra en servidor; CORS abierto.
- [x] Verificar la fórmula del sol → era incorrecta; corregida en `ARCHITECTURE.md` §9.
- [ ] Definir nombre, tagline e idioma (D5, D7) y conseguir los criterios de la competencia (D6).
- [x] Limpiar el contenido de `page.tsx` y `layout.tsx` (metadata, `lang`).
- [ ] Borrar `public/*.svg` (sin uso; pendiente de hacer a mano).
- [x] Configurar `images.remotePatterns` en `next.config.ts`.

**Hecho cuando:** `pnpm build` pasa con una página vacía y las imágenes de NASA cargan con `next/image`.

### Fase 1 — Cimientos visuales (1 jornada)
- [x] Tokens de color, tipografía y espaciado en `globals.css` (`@theme`).
- [x] Componentes base: `Section`, `Button`, `Chip` (el `GlowBackground` original se retiró en la Fase 2b).
- [x] Layout global: cabecera mínima, pie con créditos de NASA.
- [x] Portada con hero estático (título grande + una imagen real).

Código escrito 2026-12-10; falta verlo en `npm run dev`.

**Hecho cuando:** la portada ya se ve "terminada" en móvil y escritorio, aunque aún sin datos vivos.

### Fase 2 — Capa de datos (1 jornada)
- [x] `lib/nasa/types.ts` y `lib/mars/rovers.ts` (datos estáticos de misiones).
- [x] `lib/nasa/mars-feed.ts`: fetch, timeout, reintento y normalización a `MarsPhoto`. Dos formas
      de respuesta: listado general (`total_results`) y por sol (`&sol=N`, `num_images`).
- [x] `lib/nasa/image-library.ts` con consultas curadas.
- [x] ~~Snapshot de respaldo~~ → retirado el 2026-12-11 (D10: no se guarda contenido de NASA).
- [x] `api/health/route.ts`.
- [x] Tests unitarios de los normalizadores con respuestas guardadas como fixtures (Vitest, `npm test`: 35 tests).

**Hecho cuando:** con NASA caída las funciones devuelven `{ status: "unavailable" }` y la página
sigue cargando con el aviso en la sección afectada.

### Fase 2b — Estilo "catálogo científico" + Tierra, Luna y eventos (hecha 2026-12-11)
- [x] Quitar snapshot, `fallback.ts`, script y `GlowBackground`; `lib/nasa` devuelve `Live<T>`.
- [x] Nuevo estilo plano (ARCHITECTURE §10): tokens, `Section` numerada, `DataList`, `Unavailable`.
- [x] Clientes con caché: `epic.ts`, `eonet.ts`, `moon.ts` + `normalize-earth.ts` con tests.
- [x] Portada con índice "Hoy" (soles, Luna, Tierra, eventos) y secciones de Tierra, Luna y eventos.
- [x] `/earth` (último día de EPIC) y `/events` (eventos abiertos de EONET, 30 días).
- [x] `/api/health` con las seis fuentes.

**Hecho cuando:** `npm test`, `tsc` y `next build` pasan y en Vercel las tres fuentes nuevas cargan.

### Fase 3 — Galería (1–1,5 jornadas)  ← **MVP termina aquí**
- [ ] `/gallery` con filtros por rover, cámara y sol (en la URL vía `searchParams`).
- [ ] `PhotoGrid` con esqueleto de carga (`<Suspense>`) y "cargar más" vía `/api/photos`.
- [ ] Lightbox con teclado, crédito, sol, cámara y enlace a la imagen completa.
- [ ] La portada pasa a mostrar "Última foto desde Marte" (sol más reciente).

**Hecho cuando:** un usuario puede abrir `/gallery`, filtrar y ver una foto ampliada con su crédito.

### Fase 4 — "Tu día en Marte" (1 jornada)  ← **el diferenciador**
- [x] `lib/mars/sol.ts` con tests (adelantado en la Fase 2) (casos: fecha previa al aterrizaje, hoy, sol sin fotos, cambio de
      sol dentro del mismo día). Usar Mars Sol Date + longitud, ver `ARCHITECTURE.md` §9.
- [ ] `/my-sol`: selector de fecha, resultado por rover, estados vacíos amables.
- [ ] Tarjeta compartible (opcional): imagen + "Tu cumpleaños fue el sol N en Marte".

**Hecho cuando:** ingresar 2026-12-10 devuelve sol 2064 (Perseverance) y 5099 (Curiosity).

### Fase 5 — Misiones y narrativa (1 jornada)
- [ ] `/missions`: línea de tiempo (Viking → Spirit/Opportunity → Curiosity → Perseverance).
- [ ] `/missions/[rover]`: ficha, fechas, instrumentos, fotos destacadas de la Image Library.
- [ ] `/about`: fuentes, licencias, cómo se construyó.

### Fase 5b — Supabase, solo referencias (opcional, si suma a la competencia)
Coherente con D10: Supabase **nunca** guarda fotos ni copias de respuestas de NASA.
- [ ] Auth anónima + tabla `favorites (user_id, source, nasa_id, rover, sol, saved_at)` con RLS:
      se guarda el ID y la foto se vuelve a pedir a NASA al mostrarla.
- [ ] "Comparte tu sol": tabla `shared_sols (slug, date, rover, sol)`; la página compartida
      consulta el feed en vivo con esos datos.
- [ ] Realtime Presence: "N personas explorando el sol X ahora" (no guarda nada).

### Fase 6 — Pulido y entrega (1 jornada)
- [ ] Animaciones sutiles + `prefers-reduced-motion`.
- [ ] Revisión de accesibilidad y de rendimiento (Lighthouse en móvil).
- [ ] Metadata, Open Graph, favicon, textos finales.
- [ ] Despliegue en Vercel y prueba con una fuente de NASA caída (debe verse "no disponible" solo ahí).
- [ ] Guion de demo de 2–3 minutos y capturas.

## Riesgos y mitigación

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| NASA no responde el día de la demo | Media (ya hubo 404 y 503) | Alto | Caché de Next (sirve lo último mientras revalida) + `/api/health` + secciones independientes con "no disponible" |
| Filtros del feed no documentados | Alta | Medio | Filtrar en servidor; Fase 0 lo resuelve |
| Next 16 cambia APIs de caché | Media | Medio | Leer la doc en Fase 0; aislar en `lib/nasa` |
| Imágenes pesadas = sitio lento | Media | Medio | Variantes `small/medium`, `sizes`, lazy |
| Exceso de alcance | Alta | Alto | Cortar desde la Fase 5/6 hacia arriba |
| Aspecto genérico "de IA" | Media | Alto | Estilo plano "catálogo científico" (D11), sin degradados; la foto manda |

## Referencias visuales

Dirección "catálogo científico" (ARCHITECTURE §10): fichas de archivo, catálogos de museo y
publicaciones científicas. Las referencias de degradados (aurora, Lumen Atlas) quedaron descartadas.

## Siguiente paso inmediato

Fase 3 (galería). Siguen abiertas D4–D7 de `ARCHITECTURE.md` §13.
