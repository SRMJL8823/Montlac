import { config } from "../config.js";
import { tokenInstagram } from "../tokens.js";
import { adjunto, firmaMeta, pedir } from "./comun.js";

const c = config.instagram;
export const instagram = {
  id: "instagram", ventanaHoras: 24, limite: 1000, medir: s => Buffer.byteLength(s), adjuntaPdf: false,
  activo: () => !!(c.token && c.cuentaId && c.appSecret && config.meta.verifyToken),
  verificar: (cuerpo, cab) => firmaMeta(c.appSecret, cuerpo, cab["x-hub-signature-256"]),

  leer(p) {
    const eventos = [];
    if (p.object !== "instagram") return eventos;
    for (const e of p.entry || []) for (const x of e.messaging || []) {
      const m = x.message; if (!m?.mid || m.is_deleted) continue;
      const texto = m.text || (m.attachments?.length ? adjunto(m.attachments[0].type) : ""); if (!texto) continue;
      if (m.is_echo) eventos.push({ tipo: "eco", canal: "instagram", externo: x.recipient?.id, mensajeId: m.mid, texto });
      else eventos.push({ tipo: "mensaje", canal: "instagram", externo: x.sender?.id, mensajeId: m.mid, texto, fecha: new Date(Number(x.timestamp) || Date.now()).toISOString() });
    }
    return eventos.filter(x => x.externo);
  },
  async nombre(conv) {
    const r = await pedir(`https://graph.instagram.com/${config.meta.version}/${conv.externo}?fields=name,username`, { token: tokenInstagram(), metodo: "GET" });
    return r.name || (r.username ? `@${r.username}` : "");
  },
  async enviarTexto(conv, texto) {
    const r = await pedir(`https://graph.instagram.com/${config.meta.version}/${c.cuentaId}/messages`, { token: tokenInstagram(), json: { recipient: { id: conv.externo }, message: { text: texto } } });
    return r.message_id || null;
  },
};
