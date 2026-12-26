import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { hoy } from "../util.js";

let cliente;
const api = () => (cliente ??= new Anthropic({ timeout: 120000, maxRetries: 2 }));
const comunes = sistema => ({
  model: config.modelo, max_tokens: 16000,
  system: [{ type: "text", text: sistema, cache_control: { type: "ephemeral" } }],
  // Si el modelo rechaza un mensaje por seguridad, la API lo reintenta con otro modelo.
  betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
});

const texto = m => m.content.filter(b => b.type === "text").map(b => b.text).join("\n").trim();
function terminado(m) {
  if (m.stop_reason !== "end_turn") throw new Error(`El modelo terminó con "${m.stop_reason}".`);
  return m;
}

/** Agente con herramientas: el SDK las ejecuta hasta que el modelo da su respuesta final. */
export async function conversar({ sistema, mensajes, herramientas, esfuerzo }) {
  const m = await api().beta.messages.toolRunner({
    ...comunes(sistema), messages: mensajes, tools: herramientas, output_config: { effort: esfuerzo }, max_iterations: 8, thread: false,
  });
  return texto(terminado(m));
}

export async function extraer({ sistema, mensajes, formato, esfuerzo }) {
  const m = await api().beta.messages.parse({ ...comunes(sistema), messages: mensajes, output_config: { effort: esfuerzo, format: formato } });
  if (!terminado(m).parsed_output) throw new Error("El modelo no devolvió datos válidos.");
  return m.parsed_output;
}

/** Mensajes guardados → turnos. El humano que interviene habla por Montlac, igual que el agente. */
export function turnos(mensajes) {
  const r = [];
  for (const m of mensajes) {
    if (m.estado === "fallido") continue;
    const role = m.autor === "cliente" ? "user" : "assistant";
    if (!r.length && role === "assistant") continue;
    const ult = r.at(-1);
    if (ult?.role === role) ult.content += `\n${m.texto}`; else r.push({ role, content: m.texto });
  }
  while (r.at(-1)?.role === "assistant") r.pop();
  return r;
}

/** Transcripción para los agentes que analizan la charla sin participar en ella. */
export const transcripcion = mensajes => mensajes.filter(m => m.estado !== "fallido")
  .map(m => `${m.autor === "cliente" ? "CLIENTE" : "MONTLAC"} (${hoy(new Date(m.creado))}): ${m.texto}`).join("\n");

/** Dato escrito por el cliente que va dentro de un mensaje de sistema: corto, en una línea y entre comillas. */
export const citar = v => JSON.stringify(String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 80));
