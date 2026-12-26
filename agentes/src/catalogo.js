import { docs } from "./db.js";
import { n0, norm } from "./util.js";

const EMPRESA = {
  empresa: "Montlac Cap", nit: "901992856-1", email: "Info@montlac.com", telefono: "", direccion: "", ciudad: "", iva: 19, validezDias: 15,
  terminos: "Precios en pesos colombianos antes de IVA. Sujetos a disponibilidad de inventario.",
  notaEpoxicos: "Nuestros sistemas epóxicos se ofertan según el día de la oferta y la TRM.",
};
export const empresa = () => ({ ...EMPRESA, ...(docs.get("config", "general") || {}) });

export const esEpoxico = p => /EP\b|EPOXY/i.test(p.categoria || p.descripcion || "");
/** Familias comerciales GMI, con la misma asignación por defecto que la Plataforma (editable en config.familias). */
const FAMILIAS = {
  ocean: "OCEAN SEAL, sellador impermeabilizante", latex: "LATEX BONDING, refuerzo en albañilería", mortar: "MORTAR MASONRY, impermeabilización con nanotecnología",
  roket: "ROKET ELASTIK, sellador elastomérico", stucco: "STUCCO AGENT, mezcla de cemento y yeso", gator: "GATOR MASTIK, yeso en polvo",
};
const FAMILIA_DE = { "GMLATEX": "latex", "GMMORTAR": "mortar", "ESTUCO INTERIOR": "stucco", "ESTUCO EXTERIOR": "stucco" };
const uso = p => [FAMILIAS[{ ...FAMILIA_DE, ...(empresa().familias || {}) }[p.categoria]], p.linea].filter(Boolean).join("; ");

export const productosActivos = () => docs.list("productos").filter(p => p.activo !== false && n0(p.precio) > 0);

/** Igual que `precioCliente` en la Plataforma: precio especial > descuento general > lista. */
export function precioPara(p, cliente, credito) {
  const base = credito && n0(p.precioCredito) ? n0(p.precioCredito) : n0(p.precio);
  if (!cliente) return base;
  const especial = cliente.listaPrecios?.[p.id];
  if (especial != null && especial !== "") return n0(especial);
  return Math.round(base * (1 - n0(cliente.descuento) / 100));
}

/** Igual que `totales` en la Plataforma. */
export function totales(d) {
  const ivaPct = n0(d.ivaPct ?? empresa().iva);
  let bruto = 0, desc = 0;
  for (const it of d.items || []) { const b = n0(it.cantidad) * n0(it.precio); bruto += b; desc += b * n0(it.desc) / 100; }
  const base = bruto - desc, iva = base * ivaPct / 100;
  return { bruto, desc, base, ivaPct, iva, total: base + iva };
}

const compacto = s => norm(s).replace(/[^a-z0-9]/g, "");

/** Lo que ve el modelo de un producto. Nunca incluye costo ni margen. */
export function fichaProducto(p, cliente) {
  return {
    productoId: p.id, producto: p.categoria, presentacion: p.presentacion, marca: p.marca || "GMI",
    ...(uso(p) ? { uso: uso(p) } : {}),
    ...(n0(p.rendimiento) ? { rendimientoM2PorUnidad: n0(p.rendimiento) } : {}),
    ...(n0(p.unidadesEmpaque) > 1 ? { unidadesPorEmpaque: n0(p.unidadesEmpaque) } : {}),
    precioContadoSinIva: precioPara(p, cliente, false), precioCreditoSinIva: precioPara(p, cliente, true),
    ...(esEpoxico(p) ? { nota: "Epóxico: precio sujeto a confirmación por TRM." } : {}),
  };
}

const VACIAS = new Set("de del la el los las un una para con por que en y o a precio precios cuanto vale cuesta tienen".split(" "));
export function buscarProductos(consulta, limite = 25) {
  const palabras = norm(consulta).split(/[^a-z0-9/]+/).filter(w => w.length > 1 && !VACIAS.has(w));
  const orden = (a, b) => b.pts - a.pts || n0(a.p.orden) - n0(b.p.orden);
  return productosActivos().map(p => {
    const texto = compacto([p.categoria, p.presentacion, uso(p), p.marca || "GMI", esEpoxico(p) ? "epoxico" : ""].join(" "));
    const pts = palabras.filter(w => { const c = compacto(w); return texto.includes(c) || (c.length > 4 && texto.includes(c.replace(/(es|s)$/, ""))); }).length;
    return { p, pts };
  }).filter(x => x.pts || !palabras.length).sort(orden).slice(0, limite).map(x => x.p);
}

/** Líneas del catálogo, para que el agente conozca todo lo que se vende sin cargar cada precio. */
export function resumenCatalogo() {
  const lineas = new Map();
  for (const p of productosActivos().sort((a, b) => n0(a.orden) - n0(b.orden))) {
    const k = `${p.categoria} (${p.marca || "GMI"}${uso(p) ? `; ${uso(p)}` : ""})`;
    lineas.set(k, [...(lineas.get(k) || []), p.presentacion]);
  }
  return [...lineas].map(([k, v]) => `- ${k}: ${v.join(", ")}`).join("\n");
}
