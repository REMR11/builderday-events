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
| `navegar` | `pagina` | `/`, `/gallery`, `/missions`, `/my-sol`, `/about`. |
| `elegir_fecha_mi_sol` | `fecha` (AAAA-MM-DD) | `/my-sol?date=…` y devuelve el sol de cada rover (`sol.ts`). |
| `filtrar_galeria` | `rover?`, `camara?`, `sol?` | `/gallery?rover=&camera=&sol=`. |
| `abrir_foto` / `cerrar_foto` | `posicion` o `id` | Usa el registro de pantalla. |
| `ver_mision` | `rover` | `/missions/[rover]`. |

## Contrato con las páginas

- `/gallery` lee `rover`, `camera` y `sol` de `searchParams` (ya definido en ARCHITECTURE.md).
- `/my-sol` lee `date` (AAAA-MM-DD) de `searchParams`.
- Galería y Tu día en Marte llaman a:

```tsx
useVoiceScreen({
  photos: visibles.map((p) => ({ id: p.id, rover: p.rover, camera: p.camera, sol: p.sol, date: p.earthDate })),
  openPhotoId,
  openPhoto: setOpenPhotoId,
  closePhoto: () => setOpenPhotoId(null),
});
```

## Configuración

Variables de entorno (Vercel → Production y Preview):

- `ELEVENLABS_API_KEY` — key con permiso de *Conversational AI / Agents*.
- `ELEVENLABS_AGENT_ID` — id del agente creado con `agent/voice-agent.json`.

Sin ellas el sitio funciona igual; el botón muestra "El agente de voz no está configurado".

En el agente: autenticación activada (solo tokens firmados), lista de hosts permitidos y límites de
concurrencia/día para no agotar créditos en la demo.
