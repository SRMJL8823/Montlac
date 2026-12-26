import { atender } from "./agentes/atencion.js";
import { actualizarFicha } from "./agentes/crm.js";
import { canales, enviar, enviarCotizacion } from "./canales/index.js";
import { config } from "./config.js";
import { cotizacion } from "./cotizaciones.js";
import { conversacion, estadoPorExterno, marcarAtendido, marcarCrm, pasarAHumano, pendientes, ponerNombre, recibir, recibirEco, respuestasUltimas24h, ultimoMensajeCliente } from "./crm.js";

const relojes = new Map();   // "r3" responder y "c3" CRM de la conversación 3
const enCurso = new Map();

function programar(clave, ms, fn) {
  clearTimeout(relojes.get(clave));
  relojes.set(clave, setTimeout(() => {
    relojes.delete(clave);
    // Una tarea a la vez por conversación: si llega otro mensaje mientras se responde, espera su turno.
    const previa = enCurso.get(clave) || Promise.resolve();
    const esta = previa.then(fn).catch(e => console.error(`[${clave}]`, e));
    enCurso.set(clave, esta);
    esta.finally(() => { if (enCurso.get(clave) === esta) enCurso.delete(clave); });
  }, ms));
}
const programarRespuesta = (id, ms = config.esperaRespuestaMs) => programar(`r${id}`, ms, () => responder(id));
const programarCrm = (id, ms = config.esperaCrmMs) => programar(`c${id}`, ms, () => fichar(id));

export function procesar(eventos) {
  for (const e of eventos) {
    if (e.tipo === "mensaje") {
      const conv = recibir(e);
      if (!conv) continue;
      if (conv.modo === "agente") programarRespuesta(conv.id);
      programarCrm(conv.id);
    } else if (e.tipo === "eco") recibirEco(e);
    else if (e.tipo === "fallo") {
      estadoPorExterno(e.canal, e.mensajeId, "fallido");
      console.error(`[${e.canal}] no se entregó un mensaje: ${e.detalle}`);
    }
  }
}

export async function responder(id) {
  const conv = conversacion(id), tope = ultimoMensajeCliente(id);
  if (!conv || conv.modo !== "agente" || conv.atendido >= tope) return;
  if (respuestasUltimas24h(id) >= config.topeRespuestasDia) {
    marcarAtendido(id, tope);
    return pasarAHumano(conv, `El agente llegó al tope de ${config.topeRespuestasDia} respuestas en 24 horas.`);
  }
  let r;
  try { r = await atender(conv); } catch (e) {
    console.error(`[agente ${id}]`, e.message);
    marcarAtendido(id, tope);
    return pasarAHumano(conv, `El agente no pudo responder (${e.message}). El cliente está esperando.`);
  }
  // Si una persona tomó el chat mientras el agente pensaba, su respuesta se descarta.
  // Si fue el propio agente quien lo entregó, la despedida sí se envía.
  if (conversacion(id).modo !== "agente" && !r.entregado) return marcarAtendido(id, tope);
  // Se marca antes de enviar: ante una caída es peor contestar dos veces que no contestar.
  marcarAtendido(id, tope);
  try {
    await enviar(conv, "agente", r.texto);
    for (const c of r.porEnviar) await enviarCotizacion(conv, cotizacion(c), "agente");
  } catch (e) {
    console.error(`[envío ${id}]`, e.message);
    pasarAHumano(conv, `No se pudo enviar la respuesta: ${e.message}`);
  }
}

async function fichar(id) {
  const conv = conversacion(id), tope = ultimoMensajeCliente(id);
  if (!conv || conv.crm >= tope) return;
  // Instagram no manda el nombre con el mensaje; se consulta una vez y, si falla, se sigue sin él.
  if (!conv.nombre && canales[conv.canal]?.nombre) ponerNombre(id, await canales[conv.canal].nombre(conv).catch(() => ""));
  await actualizarFicha(conv);
  marcarCrm(id, tope);
}

/** Al arrancar se retoma lo que quedó a medias. */
export function retomar() {
  for (const c of pendientes()) {
    if (c.modo === "agente" && c.tope > c.atendido) programarRespuesta(c.id, 1000);
    if (c.tope > c.crm) programarCrm(c.id, 5000);
  }
}
export const devolverAlAgente = id => programarRespuesta(id, 0);
export const detener = async () => { for (const t of relojes.values()) clearTimeout(t); relojes.clear(); await Promise.allSettled(enCurso.values()); };
/** Para el simulador y las pruebas: espera a que no quede trabajo programado. */
export const enReposo = async () => { while (relojes.size || enCurso.size) await new Promise(r => setTimeout(r, 10)); };
