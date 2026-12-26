import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const e = process.env;

export const config = {
  puerto: Number(e.PORT) || 3000,
  host: e.HOST || "0.0.0.0",
  datosDir: path.resolve(RAIZ, e.DATOS_DIR || "datos"),
  urlPublica: (e.URL_PUBLICA || "").replace(/\/+$/, ""),
  zona: "America/Bogota",
  panel: { usuario: e.PANEL_USUARIO || "montlac", clave: e.PANEL_CLAVE || "" },

  modelo: e.MODELO || "claude-opus-5-6",
  // Segundos que se espera antes de responder, para juntar varios mensajes seguidos en una sola respuesta.
  esperaRespuestaMs: Number(e.ESPERA_RESPUESTA_MS ?? 5000),
  esperaCrmMs: Number(e.ESPERA_CRM_MS ?? 60000),
  topeRespuestasDia: Number(e.TOPE_RESPUESTAS_DIA) || 40,

  cotizacion: {
    // "aprobacion": una persona revisa y envía. "automatica": se envía sola si no supera el tope.
    modo: e.COTIZACION_MODO === "automatica" ? "automatica" : "aprobacion",
    topeAutomatico: Number(e.COTIZACION_TOPE_AUTOMATICO) || 0,
  },

  meta: { version: e.META_API_VERSION || "v26.0", verifyToken: e.META_VERIFY_TOKEN || "" },
  whatsapp: { token: e.WHATSAPP_TOKEN || "", phoneId: e.WHATSAPP_PHONE_ID || "", appSecret: e.WHATSAPP_APP_SECRET || "" },
  instagram: { token: e.INSTAGRAM_TOKEN || "", cuentaId: e.INSTAGRAM_CUENTA_ID || "", appSecret: e.INSTAGRAM_APP_SECRET || "" },
  tiktok: {
    clientId: e.TIKTOK_CLIENT_ID || "", clientSecret: e.TIKTOK_CLIENT_SECRET || "",
    businessId: e.TIKTOK_BUSINESS_ID || "", token: e.TIKTOK_ACCESS_TOKEN || "", refreshToken: e.TIKTOK_REFRESH_TOKEN || "",
  },
};
