import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { canales, enviar, enviarCotizacion } from "./canales/index.js";
import { ErrorCanal } from "./canales/comun.js";
import { config, RAIZ } from "./config.js";
import { cerrarTareas, cotizacion, editarCotizacion } from "./cotizaciones.js";
import { actualizarProspecto, conversacion, ETAPAS, historial, listarConversaciones, marcarAtendido, ponerModo, ultimoMensajeCliente } from "./crm.js";
import { productosActivos } from "./catalogo.js";
import { db, docs } from "./db.js";
import { importar, leerArchivo } from "./importar.js";
import { detener, devolverAlAgente, procesar, retomar } from "./motor.js";
import { pdfCotizacion } from "./pdf.js";
import { renovarTokens } from "./tokens.js";
import { hoy } from "./util.js";

class ErrorHttp extends Error { constructor(estado, m) { super(m); this.estado = estado; } }

function leerCuerpo(req, max) {
  return new Promise((ok, mal) => {
    const partes = []; let n = 0;
    req.on("data", d => { n += d.length; if (n > max) { mal(new ErrorHttp(413, "El contenido es demasiado grande.")); req.pause(); } else partes.push(d); });
    req.on("end", () => ok(Buffer.concat(partes))); req.on("error", mal);
  });
}
const json = (res, d, estado = 200) => { res.writeHead(estado, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(d)); };
const pdf = async (res, c) => { const b = await pdfCotizacion(c); res.writeHead(200, { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="Cotizacion-${c.numero}-Montlac.pdf"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" }); res.end(b); };
const iguales = (a, b) => { const h = x => crypto.createHash("sha256").update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };

function autorizado(req) {
  const [, b64 = ""] = String(req.headers.authorization || "").split(" ");
  const par = Buffer.from(b64, "base64").toString(), i = par.indexOf(":");
  const u = iguales(par.slice(0, i), config.panel.usuario), c = iguales(par.slice(i + 1), config.panel.clave);
  return i > 0 && u && c;
}

async function webhook(req, res, url, id) {
  const canal = Object.hasOwn(canales, id) ? canales[id] : null;
  if (!canal?.activo()) throw new ErrorHttp(404, "Canal no configurado.");
  if (req.method === "GET") {
    const p = url.searchParams;
    if (id === "tiktok" || p.get("hub.mode") !== "subscribe" || !iguales(p.get("hub.verify_token") || "", config.meta.verifyToken)) throw new ErrorHttp(403, "Verificación rechazada.");
    res.writeHead(200, { "Content-Type": "text/plain" }); return res.end(p.get("hub.challenge") || "");
  }
  if (req.method !== "POST") throw new ErrorHttp(405, "Método no permitido.");
  const cuerpo = await leerCuerpo(req, 2e6);
  if (!canal.verificar(cuerpo, req.headers)) { console.error(`[${id}] webhook con firma inválida`); throw new ErrorHttp(401, "Firma inválida."); }
  // Los mensajes quedan guardados antes del 200. Si algo falla, la plataforma reintenta y no se duplican.
  procesar(canal.leer(JSON.parse(cuerpo.toString("utf8"))));
  res.writeHead(200); res.end();
}

const existe = (d, que) => { if (!d) throw new ErrorHttp(404, `${que} no existe.`); return d; };

async function api(req, res, url) {
  const [, , que, id, accion] = url.pathname.split("/").map(decodeURIComponent);
  if (req.method === "GET") {
    if (que === "datos") return json(res, {
      hoy: hoy(), etapas: ETAPAS, modoCotizacion: config.cotizacion.modo, productos: productosActivos().length,
      canales: Object.fromEntries(Object.values(canales).map(c => [c.id, { activo: c.activo(), ventanaHoras: c.ventanaHoras }])),
      conversaciones: listarConversaciones(), prospectos: docs.list("prospectos"), cotizaciones: docs.list("cotizaciones"), tareas: docs.list("tareas"),
    });
    if (que === "conversacion") return json(res, { conversacion: existe(conversacion(Number(id)), "La conversación"), mensajes: historial(Number(id), 300) });
    if (que === "cotizacion" && accion === "pdf") return pdf(res, existe(cotizacion(id), "La cotización"));
    if (que === "exportar") {
      const col = n => docs.list(n).map(({ id, ...data }) => ({ id, data: n === "cotizaciones" ? { ...data, token: undefined } : data }));
      res.setHeader("Content-Disposition", `attachment; filename="montlac-agentes-${hoy()}.json"`);
      return json(res, { cotizaciones: col("cotizaciones"), prospectos: col("prospectos"), tareas: col("tareas") });
    }
    throw new ErrorHttp(404, "No encontrado.");
  }
  // Esta cabecera no la puede poner un formulario de otro sitio: evita acciones a nombre de quien tiene el panel abierto.
  if (req.method !== "POST" || req.headers["x-montlac"] !== "panel") throw new ErrorHttp(403, "Solicitud no permitida.");
  const d = JSON.parse((await leerCuerpo(req, 2e7)).toString("utf8") || "{}");

  if (que === "conversacion") {
    const c = existe(conversacion(Number(id)), "La conversación");
    if (accion === "modo") { ponerModo(c.id, d.modo === "agente" ? "agente" : "humano"); if (d.modo === "agente") devolverAlAgente(c.id); return json(res, { ok: true }); }
    if (accion === "enviar") {
      const texto = String(d.texto || "").trim(); if (!texto) throw new ErrorHttp(400, "Escribe un mensaje.");
      ponerModo(c.id, "humano"); marcarAtendido(c.id, ultimoMensajeCliente(c.id));
      await enviar(c, "humano", texto); return json(res, { ok: true });
    }
  }
  if (que === "cotizacion") {
    const c = existe(cotizacion(id), "La cotización");
    if (accion === "editar") { editarCotizacion(id, d); return json(res, { ok: true }); }
    if (accion === "enviar") { await enviarCotizacion(existe(conversacion(c.conv), "La conversación"), c, "humano"); return json(res, { ok: true }); }
    if (accion === "descartar") { docs.set("cotizaciones", id, { ...c, estado: "Perdida" }); cerrarTareas(c.numero); return json(res, { ok: true }); }
  }
  if (que === "prospecto") return json(res, existe(actualizarProspecto(id, d, "humano"), "El prospecto"));
  if (que === "tarea") { const t = existe(docs.get("tareas", id), "La tarea"); docs.set("tareas", id, { ...t, hecha: !!d.hecha }); return json(res, { ok: true }); }
  if (que === "importar") {
    try { return json(res, importar(leerArchivo(String(d.nombre || ""), String(d.texto || "")))); } catch (e) { throw new ErrorHttp(400, e.message); }
  }
  throw new ErrorHttp(404, "No encontrado.");
}

export const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://local");
  res.setHeader("X-Content-Type-Options", "nosniff"); res.setHeader("Referrer-Policy", "no-referrer");
  try {
    if (url.pathname === "/salud") return json(res, { ok: true });
    const w = /^\/webhooks\/(\w+)$/.exec(url.pathname);
    if (w) return await webhook(req, res, url, w[1]);
    const p = /^\/c\/([\w-]{32})\.pdf$/.exec(url.pathname);
    if (p) return await pdf(res, existe(docs.list("cotizaciones").find(c => c.token === p[1] && ["Enviada", "Aprobada"].includes(c.estado)), "La cotización"));

    if (!config.panel.clave) throw new ErrorHttp(503, "Define PANEL_CLAVE para habilitar el panel.");
    if (!autorizado(req)) { res.setHeader("WWW-Authenticate", 'Basic realm="Montlac", charset="UTF-8"'); throw new ErrorHttp(401, "Ingresa con tu usuario."); }
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    const archivo = { "/": ["panel.html", "text/html; charset=utf-8"], "/logo.png": ["logo-negativo.png", "image/png"] }[url.pathname];
    if (!archivo) throw new ErrorHttp(404, "No encontrado.");
    res.writeHead(200, { "Content-Type": archivo[1], "Content-Security-Policy": "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'" });
    res.end(fs.readFileSync(path.join(RAIZ, "publico", archivo[0])));
  } catch (e) {
    const estado = e.estado || (e instanceof ErrorCanal ? 409 : e instanceof SyntaxError ? 400 : 500);
    if (estado === 500) console.error("[servidor]", e);
    if (!res.headersSent) json(res, { error: estado === 500 && !url.pathname.startsWith("/api/") ? "Error interno." : e.message }, estado); else res.end();
  }
});

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  servidor.listen(config.puerto, config.host, () => {
    console.log(`Agentes Montlac en el puerto ${config.puerto}`);
    for (const c of Object.values(canales)) console.log(`  ${c.id}: ${c.activo() ? "configurado" : "sin configurar"}`);
    if (!process.env.ANTHROPIC_API_KEY) console.warn("  Falta ANTHROPIC_API_KEY: el agente no podrá responder.");
    if (!productosActivos().length) console.warn("  El catálogo está vacío: importa los productos.");
  });
  renovarTokens(); setInterval(renovarTokens, 36e5).unref();
  retomar();
  const cerrar = async () => { servidor.close(); await Promise.race([detener(), new Promise(r => setTimeout(r, 20000))]); db.close(); process.exit(0); };
  process.once("SIGTERM", cerrar); process.once("SIGINT", cerrar);
}
