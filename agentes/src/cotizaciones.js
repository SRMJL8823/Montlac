import crypto from "node:crypto";
import { config } from "./config.js";
import { docs, transaccion } from "./db.js";
import { empresa, esEpoxico, precioPara, totales } from "./catalogo.js";
import { actualizarProspecto, clienteDe, crearTarea, prospecto } from "./crm.js";
import { ahora, hoy, n0, pesos, uid } from "./util.js";

export const cotizacion = id => docs.get("cotizaciones", id);
export const cotizacionesDe = convId => docs.list("cotizaciones").filter(c => c.conv === convId).sort((a, b) => a.numero.localeCompare(b.numero));

function siguienteNumero() {
  // Prefijo propio para no chocar con los COT- de la Plataforma.
  const max = docs.list("cotizaciones").reduce((m, c) => Math.max(m, Number(/^CW-(\d+)$/.exec(c.numero)?.[1]) || 0), 0);
  return `CW-${String(max + 1).padStart(4, "0")}`;
}

/** Crea o corrige una cotización. El modelo solo elige productos y cantidades; precios y totales salen del catálogo. */
export function crearCotizacion(conv, { items, formaPago = "Contado", observaciones = "", corrigeNumero = null }) {
  return transaccion(() => {
    const cliente = clienteDe(conv), p = prospecto(conv.prospecto) || {}, credito = formaPago === "Crédito";
    if (!items?.length) throw new Error("La cotización necesita al menos un producto.");
    const vistos = new Set();
    const lineas = items.map(({ productoId, cantidad }) => {
      const pr = docs.get("productos", productoId);
      if (!pr || pr.activo === false || !n0(pr.precio)) throw new Error(`El producto "${productoId}" no existe o no está activo. Búscalo de nuevo.`);
      if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10000) throw new Error(`Cantidad no válida para ${productoId}: debe ser un entero entre 1 y 10000.`);
      if (vistos.has(productoId)) throw new Error(`${productoId} está repetido: junta las cantidades en una sola línea.`);
      vistos.add(productoId);
      return { productoId, descripcion: pr.categoria, presentacion: pr.presentacion, rendimiento: pr.rendimiento ?? "", cantidad, precio: precioPara(pr, cliente, credito), desc: 0 };
    });
    const previa = corrigeNumero ? cotizacionesDe(conv.id).find(c => c.numero === corrigeNumero) : null;
    if (corrigeNumero && !previa) throw new Error(`No hay una cotización ${corrigeNumero} en esta conversación.`);
    if (previa && previa.estado === "Aprobada") throw new Error(`${corrigeNumero} ya fue aceptada; para cambiarla debe intervenir un asesor.`);
    const reusar = previa?.estado === "Borrador";
    if (previa && !reusar) docs.set("cotizaciones", previa.id, { ...previa, estado: "Perdida", observaciones: `${previa.observaciones || ""}\nReemplazada por una nueva versión.`.trim() });

    const emp = empresa();
    const d = {
      numero: reusar ? previa.numero : siguienteNumero(), fecha: hoy(), validez: n0(emp.validezDias) || 15, ivaPct: n0(emp.iva), estado: "Borrador",
      clienteId: cliente?.id || "",
      cliente: {
        nombre: cliente?.nombre || p.empresa || p.nombre || conv.nombre || "Cliente", nit: cliente?.nit || p.nit || "", contacto: cliente?.contacto || p.nombre || conv.nombre || "",
        cargo: cliente?.cargo || "", telefono: cliente?.telefono || p.telefono || conv.telefono || "", email: cliente?.email || p.email || "",
        direccion: cliente?.direccion || "", ciudad: cliente?.ciudad || p.ciudad || "",
      },
      items: lineas, formaPago, observaciones: [observaciones, credito ? "Venta a crédito sujeta a aprobación de cupo." : ""].filter(Boolean).join("\n"),
      transportadorId: "", transporte: {}, origen: conv.canal, conv: conv.id, prospectoId: conv.prospecto,
      token: reusar ? previa.token : crypto.randomBytes(24).toString("base64url"), creado: previa?.creado || ahora(), envios: [],
    };
    const total = totales(d).total;
    const automatica = config.cotizacion.modo === "automatica" && config.cotizacion.topeAutomatico > 0
      && total <= config.cotizacion.topeAutomatico && !credito && !lineas.some(esEpoxico);
    const doc = docs.set("cotizaciones", reusar ? previa.id : uid("cot"), d);
    if (!automatica) tareaRevision(doc);
    return { doc, automatica };
  });
}

const tareaRevision = c => crearTarea({ titulo: `Revisar y enviar ${c.numero}`, detalle: `${c.cliente.nombre} · ${pesos(totales(c).total)} con IVA`, conv: c.conv, prospectoId: c.prospectoId, urgente: true });

export function editarCotizacion(id, cambios) {
  const c = cotizacion(id);
  if (!c) throw new Error("La cotización no existe.");
  if (c.estado !== "Borrador") throw new Error("Solo se puede editar un borrador.");
  const items = (cambios.items || []).map(it => {
    const cantidad = Number(it.cantidad), precio = Number(it.precio), desc = Number(it.desc || 0);
    if (!(cantidad > 0) || !(precio >= 0) || !(desc >= 0 && desc <= 100)) throw new Error("Revisa cantidades, precios y descuentos.");
    return { productoId: String(it.productoId || ""), descripcion: String(it.descripcion || ""), presentacion: String(it.presentacion || ""), rendimiento: it.rendimiento ?? "", cantidad, precio, desc };
  });
  if (!items.length) throw new Error("La cotización necesita al menos un producto.");
  const r = docs.set("cotizaciones", id, { ...c, items, observaciones: String(cambios.observaciones ?? c.observaciones) });
  tareaRevision(r);
  return r;
}

export const cerrarTareas = numero => {
  for (const t of docs.list("tareas")) if (!t.hecha && t.titulo === `Revisar y enviar ${numero}`) docs.set("tareas", t.id, { ...t, hecha: true });
};

export function marcarEnviada(c, conv) {
  const r = docs.set("cotizaciones", c.id, { ...c, estado: "Enviada", envios: [...(c.envios || []), { fecha: ahora(), a: `${conv.canal}: ${conv.telefono || conv.nombre}` }] });
  actualizarProspecto(conv.prospecto, { etapa: "Cotizado" }, "agente");
  cerrarTareas(c.numero);
  return r;
}

export function aceptarCotizacion(conv, numero) {
  const c = cotizacionesDe(conv.id).find(x => x.numero === numero);
  if (!c) throw new Error(`No hay una cotización ${numero} en esta conversación.`);
  if (c.estado !== "Enviada") throw new Error(`${numero} está en estado ${c.estado}; solo se puede aceptar una cotización enviada.`);
  if (vencida(c)) throw new Error(`${numero} ya venció; hay que generar una nueva con precios vigentes.`);
  docs.set("cotizaciones", c.id, { ...c, estado: "Aprobada" });
  actualizarProspecto(conv.prospecto, { etapa: "Negociación" }, "agente");
  crearTarea({ titulo: `Confirmar pedido de ${numero}`, detalle: `${c.cliente.nombre} aceptó por ${conv.canal}. Confirmar inventario, pago y despacho.`, conv: conv.id, prospectoId: conv.prospecto, urgente: true });
  return c;
}
const vencida = c => (Date.parse(hoy()) - Date.parse(c.fecha)) / 864e5 > n0(c.validez);
export const enlacePdf = c => `${config.urlPublica}/c/${c.token}.pdf`;

/** Resumen de una cotización para el modelo. */
export function resumenCotizacion(c) {
  const t = totales(c);
  return { numero: c.numero, estado: c.estado, fecha: c.fecha, validezDias: c.validez, vencida: vencida(c), formaPago: c.formaPago,
    items: c.items.map(i => ({ producto: `${i.descripcion} · ${i.presentacion}`, cantidad: i.cantidad, precioUnitarioSinIva: pesos(i.precio) })),
    subtotal: pesos(t.base), iva: pesos(t.iva), total: pesos(t.total) };
}
