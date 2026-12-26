import { config } from "../config.js";
import { tokenTiktok } from "../tokens.js";
import { adjunto, hmacIgual, pedir } from "./comun.js";

const c = config.tiktok;
export const tiktok = {
  id: "tiktok", ventanaHoras: 48, limite: 6000, adjuntaPdf: false,
  activo: () => !!(c.clientSecret && c.businessId && (c.token || c.refreshToken)),

  /** `TikTok-Signature: t=<segundos>,s=<hex>`, con HMAC-SHA256 sobre "<t>.<cuerpo>". */
  verificar(cuerpo, cab, ahora = Date.now()) {
    const f = Object.fromEntries(String(cab["tiktok-signature"] || "").split(",").map(x => x.trim().split("=")));
    if (!/^\d+$/.test(f.t || "") || Math.abs(ahora / 1000 - Number(f.t)) > 300) return false;
    return hmacIgual(c.clientSecret, [`${f.t}.`, cuerpo], f.s);
  },
  leer(p) {
    if (!["im_receive_msg", "im_send_msg"].includes(p.event)) return [];
    const m = typeof p.content === "string" ? JSON.parse(p.content) : p.content || {};
    if (!m.conversation_id || !m.message_id) { console.error("[tiktok] evento sin conversation_id o message_id; campos:", Object.keys(m).join(",")); return []; }
    const texto = m.text?.body || (m.type && m.type !== "text" ? adjunto(m.type) : ""); if (!texto) return [];
    const b = { canal: "tiktok", externo: m.conversation_id, mensajeId: m.message_id, texto };
    if (p.event === "im_send_msg") return [{ ...b, tipo: "eco" }];
    const t = Number(m.timestamp) || 0;
    return [{ ...b, tipo: "mensaje", nombre: typeof m.from === "string" ? m.from : "", fecha: new Date(t > 1e12 ? t : t * 1000 || Date.now()).toISOString() }];
  },
  async enviarTexto(conv, texto) {
    const r = await pedir("https://business-api.tiktok.com/open_api/v1.3/business/message/send/", { cabeceras: { "Access-Token": tokenTiktok() },
      json: { business_id: c.businessId, recipient_type: "CONVERSATION", recipient: conv.externo, message_type: "TEXT", text: { body: texto } } });
    return r.data?.message?.message_id || r.data?.message_id || null;
  },
};
