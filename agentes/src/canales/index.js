import { config } from "../config.js";
import { anotarSalida, estadoMensaje } from "../crm.js";
import { enlacePdf, marcarEnviada } from "../cotizaciones.js";
import { totales } from "../catalogo.js";
import { pdfCotizacion } from "../pdf.js";
import { partir, pesos } from "../util.js";
import { ErrorCanal } from "./comun.js";
import { instagram } from "./instagram.js";
import { tiktok } from "./tiktok.js";
import { whatsapp } from "./whatsapp.js";

export const canales = { whatsapp, instagram, tiktok };

function abrir(conv) {
  const canal = canales[conv.canal];
  if (!canal?.activo()) throw new ErrorCanal(`${conv.canal} no está configurado.`);
  const horas = (Date.now() - Date.parse(conv.ultimo_cliente || 0)) / 36e5;
  if (!(horas < canal.ventanaHoras)) throw new ErrorCanal(`Pasaron más de ${canal.ventanaHoras} h desde el último mensaje del cliente y ${conv.canal} no permite responder. Contáctalo por teléfono o espera a que escriba.`);
  return canal;
}

/** Un solo intento por mensaje: reintentar tras un corte podría duplicarlo al cliente. */
async function entregar(conv, autor, texto, enviar) {
  const id = anotarSalida(conv, autor, texto);
  try { estadoMensaje(id, "enviado", await enviar()); } catch (e) { estadoMensaje(id, "fallido"); throw e; }
}

export async function enviar(conv, autor, texto) {
  const canal = abrir(conv);
  for (const t of partir(texto, canal.limite, canal.medir)) await entregar(conv, autor, t, () => canal.enviarTexto(conv, t));
}

export async function enviarCotizacion(conv, c, autor) {
  const canal = abrir(conv);
  if (c.estado !== "Borrador") throw new ErrorCanal(`${c.numero} ya no es un borrador.`);
  const texto = `Cotización ${c.numero} por ${pesos(totales(c).total)} (IVA incluido). Válida por ${c.validez} días.`;
  if (canal.adjuntaPdf) {
    const pdf = await pdfCotizacion(c);
    await entregar(conv, autor, texto, () => canal.enviarPdf(conv, pdf, `Cotizacion-${c.numero}-Montlac.pdf`, texto));
  } else {
    if (!config.urlPublica) throw new ErrorCanal("Falta URL_PUBLICA para compartir el enlace del PDF.");
    await enviar(conv, autor, `${texto}\nDescárguela aquí: ${enlacePdf(c)}`);
  }
  return marcarEnviada(c, conv);
}
