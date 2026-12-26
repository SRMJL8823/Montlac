// Prepara el entorno: base en memoria, credenciales falsas y un fetch que imita a Meta, TikTok y la API del modelo.
import crypto from "node:crypto";
Object.assign(process.env, {
  DB_ARCHIVO: ":memory:", ANTHROPIC_API_KEY: "prueba", ESPERA_RESPUESTA_MS: "5", ESPERA_CRM_MS: "5", PANEL_CLAVE: "clave", URL_PUBLICA: "https://x.test",
  META_VERIFY_TOKEN: "verif", WHATSAPP_TOKEN: "wt", WHATSAPP_PHONE_ID: "111", WHATSAPP_APP_SECRET: "ws", INSTAGRAM_TOKEN: "it", INSTAGRAM_CUENTA_ID: "222", INSTAGRAM_APP_SECRET: "is",
  TIKTOK_CLIENT_ID: "tc", TIKTOK_CLIENT_SECRET: "ts", TIKTOK_BUSINESS_ID: "333", TIKTOK_ACCESS_TOKEN: "tt",
});
export const enviados = [], alModelo = [];
/** Guion por agente: cada función recibe la petición y devuelve los bloques de la respuesta. */
export const guion = { atencion: [], cotizador: [], crm: [] };
export const texto = t => [{ type: "text", text: t }];
export const usa = (name, input) => [{ type: "tool_use", id: `toolu_${crypto.randomUUID()}`, name, input }];
export const canal = { falla: false, trabarModelo: null };
export const FICHA = { nombre: null, empresa: null, nit: null, telefono: null, email: null, ciudad: null, tipoCliente: null, proyecto: null, m2: null, productosInteres: [], temperatura: "tibio", etapa: "Contactado", resumen: "Pidió información.", seguimiento: null };

const real = globalThis.fetch; let n = 0;
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json" } });
globalThis.fetch = async (url, init = {}) => {
  const u = String(url?.url || url);
  if (u.startsWith("http://127.0.0.1")) return real(url, init);
  if (u.includes("api.anthropic.com")) {
    const p = JSON.parse(init.body); const s = p.system[0].text, quien = s.startsWith("Eres el cotizador") ? "cotizador" : s.startsWith("Mantienes el CRM") ? "crm" : "atencion";
    alModelo.push({ ...p, quien, cabeceras: new Headers(init.headers) });
    if (quien === "atencion" && canal.trabarModelo) await canal.trabarModelo;
    const paso = guion[quien].shift();
    const r = paso ? paso(p) : quien === "crm" ? texto(JSON.stringify(FICHA)) : texto("Con gusto.");
    if (r.stop_reason) return json({ id: "m", type: "message", role: "assistant", model: p.model, content: [], usage: { input_tokens: 1, output_tokens: 1 }, ...r });
    return json({ id: "m", type: "message", role: "assistant", model: p.model, content: r, stop_reason: r[0].type === "tool_use" ? "tool_use" : "end_turn", usage: { input_tokens: 1, output_tokens: 1 } });
  }
  if (canal.falla) return json({ error: { message: "caído" } }, 500);
  if (init.method === "GET") return json({ name: "Nombre IG" });
  const id = `ext-${++n}`;
  enviados.push({ url: u, cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : init.body, cabeceras: init.headers });
  if (u.endsWith("/media")) return json({ id: "media-1" });
  if (u.includes("tiktok")) return json({ code: 0, data: { message: { message_id: id } } });
  if (u.includes("instagram")) return json({ message_id: id });
  return json({ messages: [{ id }] });
};
export const resultado = p => p.messages.at(-1).content[0];
const { importar } = await import("../src/importar.js");
importar({
  productos: [
    { id: "sello-gal", data: { categoria: "OCEAN SEAL", presentacion: "Galón", linea: "Impermeabilizante", rendimiento: 20, precio: 100000, precioCredito: 110000, costo: 12345, activo: true } },
    { id: "sello-cun", data: { categoria: "OCEAN SEAL", presentacion: "Cuñete 5 gal", linea: "Impermeabilizante", rendimiento: 100, precio: 450000, activo: true } },
    { id: "epox", data: { categoria: "GM EPOXY", presentacion: "Kit", precio: 300000, activo: true } },
    { id: "viejo", data: { categoria: "OCEAN SEAL", presentacion: "Vieja", precio: 5, activo: false } },
  ],
  clientes: [{ id: "c1", data: { nombre: "Obras Demo SAS", nit: "900", telefono: "310 000 0001", descuento: 10, listaPrecios: { "sello-cun": 400000 } } }],
});
const hmac = (s, c) => crypto.createHmac("sha256", s).update(c).digest("hex");
let k = 0;
export const wa = (t, de = "573200000009", id = `wa-${++k}`) => ({ id: "whatsapp", secreto: "ws", cuerpo: { object: "whatsapp_business_account", entry: [{ changes: [{ field: "messages", value: { metadata: { phone_number_id: "111" }, contacts: [{ wa_id: de, profile: { name: "Persona Demo" } }], messages: [{ from: de, id, timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: t } }] } }] }] } });
export const ig = (t, extra = {}, de = "ig-1", para = "222") => ({ id: "instagram", secreto: "is", cuerpo: { object: "instagram", entry: [{ id: "222", messaging: [{ sender: { id: de }, recipient: { id: para }, timestamp: Date.now(), message: { mid: `ig-${++k}`, text: t, ...extra } }] }] } });
export const tk = (t, event = "im_receive_msg") => ({ id: "tiktok", secreto: "ts", cuerpo: { client_key: "tc", event, create_time: 1, user_openid: "o", content: JSON.stringify({ conversation_id: "tk-conv", message_id: `tk-${++k}`, type: "text", text: { body: t }, from: "cliente_tk", timestamp: Date.now() }) } });
export function peticion({ id, secreto, cuerpo }, malo = false) {
  const c = JSON.stringify(cuerpo), t = Math.floor(Date.now() / 1000), s = malo ? "otro" : secreto;
  const cab = id === "tiktok" ? { "TikTok-Signature": `t=${t},s=${hmac(s, `${t}.${c}`)}` } : { "X-Hub-Signature-256": `sha256=${hmac(s, c)}` };
  return [`/webhooks/${id}`, { method: "POST", body: c, headers: cab }];
}
