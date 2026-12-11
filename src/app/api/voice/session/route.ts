/**
 * GET /api/voice/session — credencial de un solo uso para hablar con el agente de ElevenLabs.
 *
 * La API key vive solo en el servidor (ELEVENLABS_API_KEY). El navegador recibe un token de
 * conversación WebRTC de corta duración, así el agente puede ser privado.
 */
import { connection } from "next/server";

const API = "https://api.elevenlabs.io/v1/convai/conversation/token";

export async function GET() {
  await connection(); // nunca prerenderizado ni cacheado

  const apiKey = process.env.ELEVENLABS_API_KEY;
  const agentId = process.env.ELEVENLABS_AGENT_ID;
  if (!apiKey || !agentId) {
    return Response.json(
      { error: "El agente de voz no está configurado (faltan ELEVENLABS_API_KEY / ELEVENLABS_AGENT_ID)." },
      { status: 503 },
    );
  }

  try {
    const res = await fetch(`${API}?agent_id=${encodeURIComponent(agentId)}`, {
      headers: { "xi-api-key": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      console.error("[voice] ElevenLabs respondió", res.status, await res.text().catch(() => ""));
      return Response.json({ error: "No se pudo iniciar la conversación." }, { status: 502 });
    }
    const { token } = (await res.json()) as { token?: string };
    if (!token) return Response.json({ error: "Respuesta inesperada de ElevenLabs." }, { status: 502 });

    return Response.json({ conversationToken: token }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[voice] error pidiendo token", error);
    return Response.json({ error: "No se pudo contactar a ElevenLabs." }, { status: 504 });
  }
}
