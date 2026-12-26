import { config } from "../config.js";
import { adjunto, firmaMeta, pedir } from "./comun.js";

const c = config.whatsapp;
const base = () => `https://graph.facebook.com/${config.meta.version}/${c.phoneId}`;
// Meta ya puede omitir el número si la persona usa nombre de usuario; en ese caso llega solo su ID (BSUID).
const destino = conv => conv.telefono ? { to: conv.externo } : { recipient: conv.externo };

export const whatsapp = {
  id: "whatsapp", ventanaHoras: 24, limite: 4000, adjuntaPdf: true,
  activo: () => !!(c.token && c.phoneId && c.appSecret && config.meta.verifyToken),
  verificar: (cuerpo, cab) => firmaMeta(c.appSecret, cuerpo, cab["x-hub-signature-256"]),

  leer(p) {
    const eventos = [];
    for (const e of p.entry || []) for (const ch of e.changes || []) {
      const v = ch.value || {};
      if (v.metadata?.phone_number_id && v.metadata.phone_number_id !== c.phoneId) continue;
      if (ch.field === "messages") {
        for (const m of v.messages || []) {
          if (["reaction", "system", "unsupported"].includes(m.type)) continue;
          const externo = m.from || m.from_user_id; if (!externo || !m.id) continue;
          const contacto = (v.contacts || []).find(x => x.wa_id === m.from || x.user_id === m.from_user_id) || {};
          const texto = m.text?.body || m.button?.text || m.interactive?.button_reply?.title || m.interactive?.list_reply?.title
            || [adjunto(m.type), m[m.type]?.caption].filter(Boolean).join(" ");
          eventos.push({ tipo: "mensaje", canal: "whatsapp", externo, alterno: (m.from && m.from_user_id) || "", telefono: m.from ? `+${m.from}` : "",
            nombre: contacto.profile?.name || "", mensajeId: m.id, texto, fecha: new Date(Number(m.timestamp) * 1000 || Date.now()).toISOString() });
        }
        for (const s of v.statuses || []) if (s.status === "failed") eventos.push({ tipo: "fallo", canal: "whatsapp", mensajeId: s.id, detalle: s.errors?.[0]?.title || "" });
      } else if (ch.field === "smb_message_echoes") {
        // Número compartido con la app de WhatsApp Business: respuestas escritas desde el celular.
        for (const m of v.message_echoes || []) eventos.push({ tipo: "eco", canal: "whatsapp", externo: m.to || m.to_user_id, mensajeId: m.id, texto: m.text?.body || "[Archivo enviado desde el celular]" });
      }
    }
    return eventos;
  },

  async enviarTexto(conv, texto) {
    const r = await pedir(`${base()}/messages`, { token: c.token, json: { messaging_product: "whatsapp", recipient_type: "individual", ...destino(conv), type: "text", text: { body: texto, preview_url: false } } });
    return r.messages?.[0]?.id || null;
  },
  async enviarPdf(conv, pdf, nombre, leyenda) {
    const form = new FormData();
    form.set("messaging_product", "whatsapp"); form.set("type", "application/pdf");
    form.set("file", new Blob([pdf], { type: "application/pdf" }), nombre);
    const { id } = await pedir(`${base()}/media`, { token: c.token, form });
    const r = await pedir(`${base()}/messages`, { token: c.token, json: { messaging_product: "whatsapp", recipient_type: "individual", ...destino(conv), type: "document", document: { id, filename: nombre, caption: leyenda } } });
    return r.messages?.[0]?.id || null;
  },
};
