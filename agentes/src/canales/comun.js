import crypto from "node:crypto";

export class ErrorCanal extends Error {}

export function hmacIgual(secreto, contenido, firmaHex) {
  if (!secreto || !/^[0-9a-f]{64}$/i.test(firmaHex || "")) return false;
  const h = crypto.createHmac("sha256", secreto);
  for (const c of [].concat(contenido)) h.update(c);
  return crypto.timingSafeEqual(h.digest(), Buffer.from(firmaHex, "hex"));
}

/** Meta firma el cuerpo con el secreto de la app: `X-Hub-Signature-256: sha256=<hex>`. */
export const firmaMeta = (secreto, cuerpo, cabecera) => hmacIgual(secreto, cuerpo, String(cabecera || "").replace(/^sha256=/, ""));

export async function pedir(url, { token, cabeceras = {}, json, form, metodo = "POST" } = {}) {
  const r = await fetch(url, {
    method: metodo, signal: AbortSignal.timeout(20000),
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(json ? { "Content-Type": "application/json" } : {}), ...cabeceras },
    body: json ? JSON.stringify(json) : form,
  });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok || cuerpo.error || (cuerpo.code !== undefined && cuerpo.code !== 0))
    throw new ErrorCanal(`${new URL(url).host} respondió ${r.status}: ${cuerpo.error?.message || cuerpo.message || "sin detalle"}`);
  return cuerpo;
}

const NOMBRES = { image: "una imagen", audio: "una nota de voz", voice: "una nota de voz", video: "un video", document: "un documento", sticker: "un sticker", location: "una ubicación", contacts: "un contacto", share: "una publicación", share_post: "una publicación", story_mention: "una mención en su historia", ig_reel: "un reel" };
export const adjunto = tipo => `[El cliente envió ${NOMBRES[tipo] || "un archivo"}]`;
