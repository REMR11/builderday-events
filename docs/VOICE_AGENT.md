# Agente de voz (ElevenLabs Agents)

Una guía de voz que conversa con el visitante y maneja el sitio mediante **client tools**
(funciones que corren en el navegador). El agente nunca toca el DOM: cada tool valida sus
parámetros y navega a una URL de la lista permitida, o usa el registro de pantalla.

## Piezas

| Archivo | Qué hace |
|---|---|
| `src/lib/voice/tools.ts` | Lógica pura de las tools (validación, URLs, textos). Con tests. |
| `src/components/voice/VoiceAgent.tsx` | `ConversationProvider` + registro de tools + botón flotante. Montado en `layout.tsx`. |
| `src/components/voice/voice-screen.ts` | `useVoiceScreen()`: las páginas con fotos publican qué se ve y cómo abrir/cerrar una foto. |
| `src/app/api/voice/session/route.ts` | Pide a ElevenLabs un token WebRTC de un solo uso. La API key nunca llega al navegador. |
| `agent/voice-agent.json` | Configuración del agente (prompt, idioma, tools) para crearlo en ElevenLabs. |

## Client tools

| Tool | Parámetros | Efecto |
|---|---|---|
| `leer_pantalla` | — | Página, filtros, foto abierta y fotos visibles. |
| `navegar` | `pagina` | `/`, `/gallery`, `/missions`, `/my-sol`, `/earth`, `/events`. |
| `elegir_fecha_mi_sol` | `fecha` (AAAA-MM-DD) | `/my-sol?date=…&tz=…` y devuelve el sol de cada rover (`sol.ts`). |
| `filtrar_galeria` | `rover?`, `camara?`, `sol?` | `/gallery?rover=&camera=&sol=`. |
| `abrir_foto` / `cerrar_foto` | `posicion` o `id` | Abre la foto en `VoicePhotoViewer`. |
| `ver_mision` | `rover` | `/missions/[rover]`. |

## Contrato con las páginas

- `/gallery` lee `rover`, `sol` y `camera` (prefijo del instrumento) de `searchParams`.
- `/my-sol` lee `date` (AAAA-MM-DD) y `tz` (minutos respecto de UTC, positivo al este).
- `PhotoSheet` publica sus fotos con `<VoicePhotos />`, así cualquier página que use la hoja de
  contactos queda visible para `leer_pantalla` y `abrir_foto` sin tocar nada más.

## Tour de primera visita

En la primera visita aparece junto al botón una invitación: "¿Un recorrido guiado por voz?".
"Empezar el tour" abre la conversación con `modo=tour` y un primer mensaje propio; el agente
recorre inicio → galería (abre y cierra una foto) → Tu día en Marte → misiones → Tierra y eventos,
preguntando "¿seguimos?" entre paradas. "Ahora no" la descarta. En ambos casos se guarda
`marte:tour-ofrecido` en `localStorage` y no vuelve a salir.

No arranca sola: los navegadores exigen un clic del usuario para abrir el micrófono y reproducir
audio. Lógica en `src/lib/voice/tour.ts` (con tests).

## Configuración

Variables de entorno (Vercel → Production y Preview):

- `ELEVENLABS_API_KEY` — key con permiso de *Conversational AI / Agents*.
- `ELEVENLABS_AGENT_ID` — id del agente creado con `agent/voice-agent.json`
  (`agent_0301m9har15eft9v0mfd83cb8ybz`).

Sin ellas el sitio funciona igual; el botón muestra "El agente de voz no está configurado".

En el agente: autenticación activada (solo tokens firmados), lista de hosts permitidos y límites de
concurrencia/día para no agotar créditos en la demo. Variables dinámicas `pagina_inicial` y `modo`
(`tour` | `libre`); el cliente puede sobrescribir solo el primer mensaje.

Tests del agente (en ElevenLabs, adjuntos al agente, prefijo "Marte:"): navegar, fecha hablada →
mi-sol, filtro rover+cámara, ver misión, abrir foto tras leer pantalla, error de tool explicado,
tour arranca en inicio, tour pasa a la galería y modo libre no empieza tour.
