# Arquitectura — Explorador de Marte (nombre provisional)

> Estado: propuesta inicial (2026-12-10). Basada en pruebas reales contra las APIs de NASA
> ese mismo día. Lo marcado con ⚠ **verificar** no se pudo comprobar y debe confirmarse al implementar.
> Revisión 2026-12-10 (tarde): filtros del feed, CORS y fórmula del sol verificados en vivo
> (ver §3 y §9). Lo marcado con ✅ **verificado** ya no está pendiente.

## 1. Qué es

Sitio web minimalista y visual para explorar Marte con datos y fotos reales de las misiones de
NASA. Idea central: **galería viva de los rovers + una pieza interactiva propia** ("Tu día en
Marte": qué vio cada rover en el sol equivalente a una fecha elegida por el usuario).

## 2. Stack (ya existente en el repo)

| Capa | Elección | Nota |
|---|---|---|
| Framework | Next.js 16.5.1 (App Router) | `cacheComponents: true` y `partialPrefetching: true` ya activos |
| UI | React 19.3 + Tailwind CSS 4.3 | Estilos por tokens en `globals.css` (`@theme`) |
| Lenguaje | TypeScript estricto | Alias `@/*` → `src/*` |
| Despliegue | Vercel (propuesto) | Sin base de datos: todo viene de NASA |

Sin dependencias nuevas en la fase 1. Se evalúa añadir una librería de animación solo si el CSS
no alcanza.

> ✅ **Next.js 16 difiere de versiones anteriores.** Con una instalación limpia la documentación
> de la versión exacta está en `node_modules/next/dist/docs/` (leída el 2026-12-10). Puntos que
> afectan al diseño:
> - Los errores lanzados dentro de `"use cache"` se serializan y pierden su tipo: las funciones en
>   caché devuelven `{ ok, data | reason }` en lugar de lanzar.
> - `cacheLife` puede llamarse condicionalmente: éxito → minutos/días, fallo → `"seconds"`.
> - En serverless (Vercel) la caché en memoria de `"use cache"` no persiste entre peticiones;
>   si NASA recibe demasiadas llamadas, pasar a `"use cache: remote"`.
> - Los Route Handlers no admiten `export const revalidate`/`dynamic` con Cache Components;
>   `/api/health` usa `await connection()` para ejecutarse siempre en tiempo de petición.

## 3. Fuentes de datos (verificadas el 2026-12-10)

| Fuente | Estado | Uso |
|---|---|---|
| **Feed de imágenes crudas Mars 2020 (Perseverance)** `https://mars.nasa.gov/rss/api/?feed=raw_images&category=mars2020&feedtype=json` | ✅ 200, datos al día (sol 2064) | Galería principal |
| **Mismo feed, `category=msl` (Curiosity)** | ✅ 200 (sol 5099) | Galería principal |
| **NASA Image and Video Library** `https://images-api.nasa.gov/search` | ✅ 200, sin API key | Fotos históricas/curadas, hero, misiones antiguas |
| Mars Rover Photos API `api.nasa.gov/mars-photos/...` | ❌ **404** (archivada) | **No usar** |
| APOD `api.nasa.gov/planetary/apod` | ⚠ 503 en las pruebas | **No depender**; opcional |
| **EPIC** `https://epic.gsfc.nasa.gov/api/natural` (y `/date/YYYY-MM-DD`) | ✅ 200, sin key (verificado 2026-12-11; último día 2026-12-08) | `/earth` y portada: la Tierra completa desde DSCOVR. Imágenes en `epic.gsfc.nasa.gov/archive/natural/YYYY/MM/DD/{jpg,png,thumbs}/` |
| **EONET v3** `https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30` | ✅ 200, sin key | `/events` y portada: eventos naturales abiertos |
| **Dial-a-Moon (NASA SVS)** `https://svs.gsfc.nasa.gov/api/dialamoon/YYYY-MM-DDTHH:mm` | ✅ 200, sin key; sin CORS (solo servidor) | Portada: fase, iluminación y render de la Luna. La URL de la imagen llega en `http://` y se pasa a `https://` |

Hechos útiles del feed (comprobados):
- Respuesta: `{ images[], per_page, page, total_results, total_images, mission, type }`.
- Cada imagen trae: `sol`, `imageid`, `camera.instrument`, `caption`, `credit`, `date_taken_utc`,
  `date_taken_mars`, `title`, `site`, `drive`, `link`, `json_link` y `image_files`
  (`small` 320 px, `medium` 800 px, `large` 1200 px, `full_res` PNG).
- Endpoint de novedades: `...&feedtype=json&latest=true` → `latest_sol`, `latest_sols[]`, `total`.
- Paginación con `num`, `page` y `order=sol+desc` (solo para el listado general, sin `sol`).
- ✅ **verificado — filtro por sol:** el parámetro que funciona es `&sol=N`
  (p. ej. `...&category=mars2020&sol=2000`). Devuelve **todas** las fotos de ese sol en una sola
  respuesta con otra forma: `{ sol, images[], num_images, type, most_recent, mission }` (sin
  `total_results`). Con `sol` se **ignoran** `num`, `page` y cualquier filtro de cámara.
  Volumen observado: 33 fotos (Perseverance, sol 2000) y 271 (Curiosity, sol 4000).
- ✅ **verificado — lo que NO filtra:** `condition_1=…:sol:eq`, `condition_2=…`, rangos
  `gte`/`lte`, `extended=sol::N`, `instrument=` y `camera=` se ignoran y devuelven el listado
  general. `search=` devuelve HTML (error).
- ✅ **verificado — cámara:** no hay filtro en la API. Se filtra en servidor por
  `camera.instrument` sobre la respuesta de `&sol=N`; "cargar más" pagina esa lista en nuestro lado.
- ✅ **verificado — CORS:** el feed responde `Access-Control-Allow-Origin: *` y la Image Library
  también acepta `fetch` desde otro origen. Aun así se mantiene D1 (todo por el servidor), por
  caché, estado "no disponible" uniforme y para no enviar campos pesados al cliente.
- Curiosity (`msl`) devuelve `date_taken_mars: "UNK"`; Perseverance trae `Sol-02000M13:16:53`.
- La Image Library con consultas amplias es ruidosa (`q=mars` devuelve, por ejemplo, un evento en
  Mars, Pennsylvania). Usar consultas curadas (`mars perseverance`, `mars curiosity`, `mars viking`)
  y filtrar por palabras clave.

Los datos están en dominio público de NASA. Cada foto debe mostrar su `credit` y la página
`/about` debe citar las fuentes.

## 4. Principio de diseño de la arquitectura

**El navegador nunca habla con NASA.** Server Components y Route Handlers llaman a NASA, normalizan
y cachean. Razones: (a) un único punto de caché (CORS sí está abierto, ver §3), (b) las APIs han fallado (404/503) y necesitamos un
punto único para degradar con gracia, (c) el feed devuelve campos pesados (`camera_model`, `xyz`,
`attitude`) que el cliente no necesita.

```
 Navegador ──► Next.js (Server Components / Route Handlers)
                  │
                  ├─ src/lib/nasa/*   cliente + normalizadores (1 por fuente)
                  │       │
                  │       ├─► mars.nasa.gov  (feed raw_images)
                  │       ├─► images-api.nasa.gov
                  │       ├─► epic.gsfc.nasa.gov   (Tierra)
                  │       ├─► eonet.gsfc.nasa.gov  (eventos naturales)
                  │       └─► svs.gsfc.nasa.gov    (Luna)
                  │
                  └─ "use cache" + cacheLife/cacheTag  (capa de caché; nada se guarda en el repo, D10)
```

## 5. Estructura de carpetas propuesta

```
src/
  app/
    layout.tsx                 fuentes, fondo base, metadata
    page.tsx                   Inicio (hero + resumen)
    globals.css                tokens de diseño (@theme)
    missions/
      page.tsx                 línea de tiempo de misiones
      [rover]/page.tsx         detalle de un rover (curiosity | perseverance | ...)
    gallery/page.tsx           galería con filtros (searchParams: rover, camera, sol)
    my-sol/page.tsx            pieza interactiva "Tu día en Marte"
    about/page.tsx             fuentes, créditos, aviso de datos
    api/
      photos/route.ts          GET proxy paginado (para "cargar más")
      health/route.ts          GET estado de cada fuente (útil el día de la demo)
  components/
    ui/                        Button, Chip, Section, DataList, Unavailable/Loading
    sky/                       paneles de Tierra (EPIC), Luna y eventos (EONET), índice "Hoy"
    gallery/                   PhotoGrid, PhotoCard, FilterBar, Lightbox
    missions/                  Timeline, RoverCard
  lib/
    nasa/
      mars-feed.ts             fetch + normalización del feed raw_images
      image-library.ts         fetch + normalización de images-api
      types.ts                 tipos de dominio (MarsPhoto, Rover, ...)
      epic.ts eonet.ts moon.ts clientes de Tierra, eventos y Luna
      normalize-earth.ts       normalizadores puros de esas tres fuentes
      index.ts                 API para páginas: devuelve Live<T> (ok | unavailable)
    mars/
      rovers.ts                datos estáticos de misiones (fechas de aterrizaje, etc.)
      sol.ts                   conversión fecha terrestre ⇄ sol
    earth/page.tsx             la Tierra, último día publicado (EPIC)
    events/page.tsx            eventos naturales abiertos (EONET)
docs/
  ARCHITECTURE.md  PLAN.md
```

## 6. Modelo de dominio (independiente de NASA)

```ts
type RoverId = "perseverance" | "curiosity" | "opportunity" | "spirit";

type MarsPhoto = {
  id: string;            // imageid del feed o nasa_id de la Image Library
  rover: RoverId | null; // null para fotos de archivo no ligadas a un rover
  sol: number | null;
  camera: string | null; // camera.instrument
  takenAt: string | null; // ISO UTC
  caption: string;
  credit: string;        // "NASA/JPL-Caltech" etc.
  sources: { small: string; medium: string; large: string; full?: string };
  origin: "raw-feed" | "image-library" | "epic";
};
```

Los componentes **solo** conocen `MarsPhoto`. Cambiar o añadir una fuente implica tocar solo
`lib/nasa/`.

## 7. Caché y renderizado (Next 16 con `cacheComponents`)

- Con `cacheComponents: true`, lo que accede a datos dinámicos debe quedar dentro de `<Suspense>` o
  usar `"use cache"`. Todo acceso a NASA va en funciones con `"use cache"` y `cacheLife`.
- Perfiles de caché (✅ implementados en `lib/nasa/mars-feed.ts` e `image-library.ts`):
  - Feed "latest" y últimas fotos: ~10–15 min (`cacheTag("latest")`).
  - Fotos de un sol concreto: horas/días (los datos de un sol pasado no cambian).
  - Image Library y datos de misiones: ~1 día.
- `searchParams` en `/gallery` es dinámico: la grilla va en un componente con `<Suspense>` y un
  esqueleto de carga; el resto de la página se prerenderiza estático.
- Imágenes con `next/image` y `sizes`, usando las variantes `small`/`medium` del feed. Requiere
  `images.remotePatterns` en `next.config.ts` para `mars.nasa.gov` y `images-assets.nasa.gov`
  (hoy no está configurado).

## 8. Resiliencia (importante para una competencia)

En las pruebas del día de este documento, 2 de 5 endpoints probados fallaron (404 y 503). Por eso:

1. **Timeouts** cortos y 1 reintento en `lib/nasa/*`.
2. **Sin copias guardadas (D10):** el sitio solo consume las APIs. La cadena es fuente en vivo →
   última respuesta en la caché de Next (que sigue sirviéndose como *stale* mientras se revalida)
   → estado "Fuente no disponible". Un fallo se cachea solo 1 minuto (`cacheLife("seconds")`).
3. `lib/nasa/index.ts` devuelve `Live<T>` = `{ status: "ok", data }` o `{ status: "unavailable", reason }`.
   Cada sección va en su propio `<Suspense>` y muestra `<Unavailable>` si su fuente falla; el resto
   de la página sigue funcionando.
4. `/api/health` consulta las seis fuentes (2 feeds, Image Library, EPIC, EONET, Dial-a-Moon) y
   devuelve su estado, para revisarlo antes de presentar.
5. `next/image` sirve las fotos desde los servidores de NASA; su caché de optimización es
   temporal, no un almacenamiento propio.

## 9. Pieza interactiva: "Tu día en Marte" (`/my-sol`)

El usuario elige una fecha (por defecto su cumpleaños). Se calcula el **sol** de cada rover:

> ✅ **Corregido (2026-12-10).** La fórmula anterior, `floor((fecha − aterrizaje) / 88 775,244 s)`,
> es **incorrecta**: el sol de misión empieza a la medianoche solar local del sitio, no a la hora
> del aterrizaje. Con ella el 2026-12-10 a las 12:00 UTC daba 2063 para Perseverance (real: 2064).

Fórmula correcta, con el Mars Sol Date (MSD, Allison & McEwen 2000):

```
JD_TT   = JD_UTC + (37 + 32,184) / 86 400          // TT − UTC = 69,184 s
MSD     = (JD_TT − 2 405 522,0028779) / 1,0274912517
LMSD    = MSD + longitudEste / 360                  // día solar medio local del sitio
sol     = floor(LMSD) − offsetRover
```

| Rover | Longitud este | offsetRover (sol 0) |
|---|---|---|
| Curiosity | 137,4° | 49 269 |
| Perseverance | 77,45° | 52 304 |

Validado contra el feed: Perseverance sol 1000 y 2000 (la hora LMST calculada coincide con
`date_taken_mars` al minuto) y Curiosity sol 4000 y 5000 (todas las fotos caen dentro del sol).
El 2026-12-10 da 2064 (Perseverance) y 5099 (Curiosity) durante la mayor parte del día UTC.

**Regla de fecha → sol:** un día terrestre se solapa con 2 soles. Se usa el sol que corresponde al
**mediodía de la zona horaria del usuario** en la fecha elegida (determinista y fácil de explicar).
Los tests deben cubrir el cambio de sol dentro de un mismo día.

Se muestran las fotos de ese sol por rover. Casos límite: fecha anterior al aterrizaje (mensaje
amable + el rover más cercano), o sol sin fotos (se ofrece el sol vecino más cercano con datos).
Es **lógica pura** en `lib/mars/sol.ts`, fácil de probar con tests unitarios.

## 10. Identidad visual: "catálogo científico" (cambiada el 2026-12-11)

El resplandor con degradados se descartó: el usuario lo vio "muy IA". La nueva dirección toma
como referencia una ficha de archivo o un catálogo de museo: la foto de NASA es la protagonista y
todo lo demás es información ordenada.

- **Plano:** sin degradados, resplandores, desenfoques ni sombras. Esquinas rectas.
- **Base:** casi negro `#0B0B0C`, texto `#ECEBE8`, atenuado `#8E8C88`; líneas de 1 px `#2A2A2C`
  (fuerte `#4A4A4E`) para separar filas, secciones y tablas.
- **Un solo acento:** óxido `#D4552B`, para datos vivos, hover y el punto del titular. El ámbar
  `#F2A65A` queda solo para el foco de teclado.
- **Tipografía:** Geist en titulares muy grandes; Geist Mono en mayúsculas pequeñas (`label`) para
  rótulos, números de ficha ("02 · Tierra"), soles, coordenadas y créditos. Cifras tabulares.
- **Estructura:** secciones numeradas con línea superior, tablas y listas de datos (`DataList`),
  pies de foto tipo "Fig. 01 · …" con crédito siempre visible.
- **Movimiento:** casi nada (cambios de color al pasar el cursor). Respetar `prefers-reduced-motion`.
- Los colores y fuentes viven como tokens en `globals.css` (`@theme`), nunca como valores sueltos.

## 11. Accesibilidad y rendimiento

- `alt` descriptivo a partir de `caption`/`title`; foco visible; navegación por teclado en el
  lightbox; contraste AA.
- Presupuesto: LCP < 2,5 s en la portada; ninguna imagen sobre 1200 px en la grilla.
- Sin cookies ni analítica en la fase 1.

## 12. Seguridad y configuración

- La Image Library y el feed no requieren clave. `api.nasa.gov` usa `DEMO_KEY` (límites bajos) y
  solo se emplearía para APOD (opcional); si se usa, la clave va en `.env.local` (`NASA_API_KEY`),
  nunca en el cliente.
- El proxy `/api/photos` valida y acota parámetros (`num` ≤ 50, `rover` en lista blanca) para no
  convertirse en un proxy abierto.

## 13. Decisiones tomadas y abiertas

| # | Decisión | Estado |
|---|---|---|
| D1 | Nunca llamar a NASA desde el navegador | Tomada |
| D2 | No usar la Mars Rover Photos API (404) | Tomada |
| D3 | Dominio propio `MarsPhoto` + normalizadores | Tomada |
| D4 | Producto = galería/narrativa + "Tu día en Marte" | **Supuesto**, confirmar con el usuario |
| D5 | Nombre del proyecto y tagline | Abierta |
| D6 | Requisitos exactos de la competencia (criterios, fecha límite, idioma) | Abierta |
| D7 | Idioma del sitio (es / en / ambos) | Abierta (provisional: español) |
| D8 | Filtrar por sol con `&sol=N` y la cámara en servidor | Tomada (verificado) |
| D9 | Sol por Mars Sol Date + longitud; regla "mediodía local" | Tomada (verificado) |
| D10 | No guardar contenido de NASA: solo consumir las APIs (caché de Next); si fallan, estado "no disponible". Supabase, si se usa, guarda solo referencias (IDs, sol, fecha) | Tomada (usuario, 2026-12-11) |
| D11 | Estilo "catálogo científico" plano, sin degradados | Tomada (usuario, 2026-12-11) |
| D12 | Sumar Tierra (EPIC), eventos naturales (EONET) y Luna (Dial-a-Moon) | Tomada (usuario, 2026-12-11) |
