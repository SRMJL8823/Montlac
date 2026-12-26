import { db, docs, transaccion } from "./db.js";
import { ahora, hoy, telefono10, uid } from "./util.js";

export const ETAPAS = ["Nuevo", "Contactado", "Cotizado", "Negociación", "Ganado", "Perdido"];
const TEXTO_CORTO = ["nombre", "empresa", "nit", "telefono", "email", "ciudad", "tipoCliente"];

/* ---------------------------------------------------------------- conversaciones */
const q = {
  porId: db.prepare("SELECT * FROM conversaciones WHERE id=?"),
  porExterno: db.prepare("SELECT * FROM conversaciones WHERE canal=? AND (externo=? OR (?<>'' AND (alterno=? OR externo=?)))"),
  crear: db.prepare("INSERT INTO conversaciones(canal,externo,alterno,nombre,telefono,prospecto) VALUES(?,?,?,?,?,?)"),
  datos: db.prepare("UPDATE conversaciones SET nombre=CASE WHEN ?<>'' THEN ? ELSE nombre END, alterno=CASE WHEN ?<>'' THEN ? ELSE alterno END WHERE id=?"),
  msg: db.prepare("INSERT OR IGNORE INTO mensajes(conv,canal,externo,autor,texto,estado,creado) VALUES(?,?,?,?,?,?,?)"),
  toque: db.prepare("UPDATE conversaciones SET ultimo=? WHERE id=?"),
  toqueCliente: db.prepare("UPDATE conversaciones SET ultimo=?, ultimo_cliente=? WHERE id=?"),
  modo: db.prepare("UPDATE conversaciones SET modo=? WHERE id=?"),
  atendido: db.prepare("UPDATE conversaciones SET atendido=MAX(atendido,?) WHERE id=?"),
  crm: db.prepare("UPDATE conversaciones SET crm=MAX(crm,?) WHERE id=?"),
  historial: db.prepare("SELECT * FROM (SELECT * FROM mensajes WHERE conv=? ORDER BY id DESC LIMIT ?) ORDER BY id"),
  ultimoCliente: db.prepare("SELECT MAX(id) id FROM mensajes WHERE conv=? AND autor='cliente'"),
  estadoMsg: db.prepare("UPDATE mensajes SET estado=?, externo=COALESCE(?,externo) WHERE id=?"),
  estadoExterno: db.prepare("UPDATE mensajes SET estado=? WHERE canal=? AND externo=?"),
  existe: db.prepare("SELECT id FROM mensajes WHERE canal=? AND externo=?"),
  salidaReciente: db.prepare("SELECT id FROM mensajes WHERE conv=? AND autor<>'cliente' AND texto=? AND creado>? LIMIT 1"),
  respuestasDesde: db.prepare("SELECT COUNT(*) n FROM mensajes WHERE conv=? AND autor='agente' AND creado>?"),
  lista: db.prepare("SELECT c.*, (SELECT texto FROM mensajes m WHERE m.conv=c.id ORDER BY m.id DESC LIMIT 1) texto FROM conversaciones c ORDER BY ultimo DESC LIMIT 200"),
  pendientes: db.prepare("SELECT c.id, c.modo, c.atendido, c.crm, (SELECT MAX(id) FROM mensajes m WHERE m.conv=c.id AND autor='cliente') tope FROM conversaciones c"),
};

export const conversacion = id => q.porId.get(id) || null;
export const listarConversaciones = () => q.lista.all();
export const historial = (id, n = 40) => q.historial.all(id, n);
export const ultimoMensajeCliente = id => q.ultimoCliente.get(id)?.id || 0;
export const ponerModo = (id, modo) => q.modo.run(modo, id);
export const marcarAtendido = (id, msg) => q.atendido.run(msg, id);
export const ponerNombre = (id, nombre) => q.datos.run(nombre, nombre, "", "", id);
export const marcarCrm = (id, msg) => q.crm.run(msg, id);
export const estadoMensaje = (id, estado, externo = null) => q.estadoMsg.run(estado, externo, id);
export const estadoPorExterno = (canal, externo, estado) => q.estadoExterno.run(estado, canal, externo);
export const pendientes = () => q.pendientes.all();
export const respuestasUltimas24h = id => q.respuestasDesde.get(id, new Date(Date.now() - 864e5).toISOString()).n;

/** Busca un cliente registrado por celular. Solo WhatsApp prueba de quién es el número. */
export function clientePorTelefono(tel) {
  const t = telefono10(tel);
  return t ? docs.list("clientes").find(c => telefono10(c.telefono) === t) || null : null;
}

/** Cliente registrado de una conversación. Únicamente por el número verificado de WhatsApp:
 *  lo que alguien escriba (nombre, NIT) no da acceso a precios especiales. */
export const clienteDe = conv => conv.canal === "whatsapp" ? clientePorTelefono(conv.telefono) : null;

function abrirConversacion({ canal, externo, alterno = "", nombre = "", telefono = "" }) {
  const c = q.porExterno.get(canal, externo, alterno, alterno, alterno);
  if (c) { q.datos.run(nombre, nombre, alterno, alterno, c.id); return q.porId.get(c.id); }
  const cli = canal === "whatsapp" ? clientePorTelefono(telefono) : null;
  const id = uid("pro");
  docs.set("prospectos", id, {
    nombre: cli?.contacto || nombre, empresa: cli?.nombre || "", nit: cli?.nit || "", telefono, email: cli?.email || "", ciudad: cli?.ciudad || "",
    tipoCliente: "", canal, clienteId: cli?.id || "", etapa: "Nuevo", temperatura: "", proyecto: "", m2: null, productosInteres: [],
    resumen: "", bloqueados: [], creado: ahora(), historia: [{ fecha: ahora(), nota: `Primer contacto por ${canal}` }],
  });
  const r = q.crear.run(canal, externo, alterno, nombre, telefono, id);
  return q.porId.get(Number(r.lastInsertRowid));
}

/** Guarda un mensaje entrante. Devuelve null si ya se había recibido (las plataformas reintentan). */
export function recibir(m) {
  return transaccion(() => {
    if (q.existe.get(m.canal, m.mensajeId)) return null;
    const conv = abrirConversacion(m);
    q.msg.run(conv.id, m.canal, m.mensajeId, "cliente", String(m.texto).slice(0, 6000), "", ahora());
    q.toqueCliente.run(ahora(), m.fecha || ahora(), conv.id);
    return q.porId.get(conv.id);
  });
}

/** Mensaje que salió de la cuenta (eco). Si no lo enviamos nosotros, lo escribió una persona
 *  desde la app del canal: se guarda y el agente deja de responder en esa conversación. */
export function recibirEco(m) {
  return transaccion(() => {
    const conv = q.porExterno.get(m.canal, m.externo, "", "", "");
    if (!conv || q.existe.get(m.canal, m.mensajeId)) return false;
    const reciente = new Date(Date.now() - 10 * 60e3).toISOString();
    if (q.salidaReciente.get(conv.id, m.texto, reciente)) return false;
    q.msg.run(conv.id, m.canal, m.mensajeId, "humano", m.texto, "enviado", ahora());
    q.toque.run(ahora(), conv.id);
    q.modo.run("humano", conv.id);
    q.atendido.run(ultimoMensajeCliente(conv.id), conv.id);
    return true;
  });
}

export function anotarSalida(conv, autor, texto) {
  const r = q.msg.run(conv.id, conv.canal, null, autor, texto, "enviando", ahora());
  q.toque.run(ahora(), conv.id);
  return Number(r.lastInsertRowid);
}

/* ---------------------------------------------------------------- prospectos y tareas */
export const prospecto = id => docs.get("prospectos", id);
const limpio = v => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 160);

/** `quien` = "agente" respeta lo que una persona ya corrigió; "humano" bloquea lo que edita. */
export function actualizarProspecto(id, cambios, quien) {
  const p = prospecto(id); if (!p) return null;
  const bloqueados = new Set(p.bloqueados || []);
  const poner = (k, v) => {
    if (quien === "agente" && bloqueados.has(k)) return;
    if (quien === "humano" && p[k] !== v) bloqueados.add(k);
    p[k] = v;
  };
  for (const k of TEXTO_CORTO) if (cambios[k] != null && (limpio(cambios[k]) || quien === "humano")) poner(k, limpio(cambios[k]));
  for (const k of ["proyecto", "resumen"]) if (cambios[k] != null) poner(k, String(cambios[k]).slice(0, 2000));
  if (["frío", "tibio", "caliente"].includes(cambios.temperatura)) poner("temperatura", cambios.temperatura);
  if (cambios.m2 != null && Number(cambios.m2) > 0) poner("m2", Number(cambios.m2));
  if (Array.isArray(cambios.productosInteres) && cambios.productosInteres.length) poner("productosInteres", cambios.productosInteres.map(limpio).slice(0, 12));
  if (ETAPAS.includes(cambios.etapa) && cambios.etapa !== p.etapa) {
    const avanza = ETAPAS.indexOf(cambios.etapa) > ETAPAS.indexOf(p.etapa);
    // El agente solo avanza, y nunca cierra: ganar o perder una venta lo marca una persona.
    if (quien === "humano" || (avanza && !["Ganado", "Perdido"].includes(cambios.etapa) && !["Ganado", "Perdido"].includes(p.etapa))) {
      p.historia = [...(p.historia || []), { fecha: ahora(), nota: `Etapa: ${p.etapa} → ${cambios.etapa} (${quien})` }].slice(-100);
      p.etapa = cambios.etapa;
    }
  }
  p.bloqueados = [...bloqueados];
  p.actualizado = ahora();
  return docs.set("prospectos", id, p);
}

export function crearTarea({ titulo, detalle = "", conv = null, prospectoId = "", vence = hoy(), urgente = false }) {
  const t = limpio(titulo);
  const igual = docs.list("tareas").find(x => !x.hecha && x.conv === conv && x.titulo === t);
  if (igual) return docs.set("tareas", igual.id, { ...igual, detalle: String(detalle || igual.detalle).slice(0, 1000), urgente: igual.urgente || urgente });
  return docs.set("tareas", uid("tar"), { titulo: t, detalle: String(detalle).slice(0, 1000), conv, prospectoId, vence, urgente, hecha: false, creado: ahora() });
}

export function pasarAHumano(conv, motivo, urgente = true) {
  ponerModo(conv.id, "humano");
  crearTarea({ titulo: `Atender a ${conv.nombre || conv.telefono || "cliente"} por ${conv.canal}`, detalle: motivo, conv: conv.id, prospectoId: conv.prospecto, urgente });
}
