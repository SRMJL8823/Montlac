import { config } from "./config.js";
import { docs } from "./db.js";
import { pedir } from "./canales/comun.js";

// Los tokens de Instagram (60 días) y TikTok (24 horas) vencen. Se renuevan solos y el vigente queda en la base.
const leer = canal => docs.get("sistema", `token-${canal}`);
const guardar = (canal, d) => docs.set("sistema", `token-${canal}`, { ...d, renovado: Date.now() });
/** Si cambian el token en .env, ese manda sobre el guardado. */
const vigente = (canal, semilla) => { const g = leer(canal); return g && g.semilla === semilla ? g : null; };

export const tokenInstagram = () => vigente("instagram", config.instagram.token)?.token || config.instagram.token;
export const tokenTiktok = () => vigente("tiktok", config.tiktok.refreshToken)?.token || config.tiktok.token;

export async function renovarTokens() {
  const ig = config.instagram, tt = config.tiktok, H = 36e5;
  if (ig.token) {
    const g = vigente("instagram", ig.token) || guardar("instagram", { semilla: ig.token, token: ig.token });
    if (Date.now() - g.renovado > 7 * 24 * H) try {
      const r = await pedir(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(g.token)}`, { metodo: "GET" });
      guardar("instagram", { semilla: ig.token, token: r.access_token });
    } catch (e) { console.error("[tokens] Instagram:", e.message); }
  }
  if (tt.refreshToken && tt.clientId) {
    const g = vigente("tiktok", tt.refreshToken);
    if (!g || Date.now() - g.renovado > 12 * H) try {
      const r = await pedir("https://business-api.tiktok.com/open_api/v1.3/tt_user/oauth2/refresh_token/", { json: { client_id: tt.clientId, client_secret: tt.clientSecret, grant_type: "refresh_token", refresh_token: g?.refresh || tt.refreshToken } });
      guardar("tiktok", { semilla: tt.refreshToken, token: r.data.access_token, refresh: r.data.refresh_token || g?.refresh || tt.refreshToken });
    } catch (e) { console.error("[tokens] TikTok:", e.message); }
  }
}
