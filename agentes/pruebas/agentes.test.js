import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { alModelo, canal, enviados, FICHA, guion, ig, peticion, resultado, texto, tk, usa, wa } from "./apoyo.js";
const { servidor } = await import("../src/servidor.js");
const { enReposo } = await import("../src/motor.js");
const { docs, db } = await import("../src/db.js");
const { config } = await import("../src/config.js");
const crm = await import("../src/crm.js");
const { buscarProductos, resumenCatalogo, totales } = await import("../src/catalogo.js");
const { partir } = await import("../src/util.js");

let base;
before(async () => { await new Promise(r => servidor.listen(0, "127.0.0.1", r)); base = `http://127.0.0.1:${servidor.address().port}`; });
after(() => servidor.close());
beforeEach(() => {
  db.exec("DELETE FROM mensajes; DELETE FROM conversaciones; DELETE FROM docs WHERE col IN ('cotizaciones','prospectos','tareas')");
  enviados.length = alModelo.length = 0; for (const k in guion) guion[k] = []; canal.falla = false; canal.trabarModelo = null;
  config.cotizacion.modo = "aprobacion"; config.cotizacion.topeAutomatico = 0;
});
const llega = async (m, malo) => { const [r, o] = peticion(m, malo); const x = await fetch(base + r, o); await enReposo(); return x.status; };
const auth = { Authorization: "Basic " + Buffer.from("montlac:clave").toString("base64") };
const panel = async (r, cuerpo) => { const x = await fetch(`${base}/api/${r}`, cuerpo ? { method: "POST", body: JSON.stringify(cuerpo), headers: { ...auth, "X-Montlac": "panel" } } : { headers: auth }); return { estado: x.status, d: await x.json() }; };
const conv = () => crm.listarConversaciones()[0];
const tareas = () => docs.list("tareas").filter(t => !t.hecha);
const cots = () => docs.list("cotizaciones");
/** Guion en el que atención pide la cotización y el cotizador la crea. */
const pideCotizacion = (items, extra = {}) => {
  guion.atencion.push(() => usa("solicitar_cotizacion", { detalle: "x", nombre: null, empresa: null, nit: null, ciudad: null, email: null, ...extra.datos }), extra.fin || (() => texto("Lista su cotización.")));
  guion.cotizador.push(() => usa("crear_cotizacion", { items, formaPago: extra.formaPago || "Contado", observaciones: "", corrigeNumero: extra.corrige || null }), () => texto("Creada."));
};

test("responde por los tres canales con el formato de cada uno", async () => {
  assert.equal(await llega(wa("hola")), 200); assert.equal(await llega(ig("hola")), 200); assert.equal(await llega(tk("hola")), 200);
  const [w, i, t] = enviados.filter(e => e.cuerpo);
  assert.match(w.url, /graph\.facebook\.com\/v[\d.]+\/111\/messages/); assert.equal(w.cuerpo.to, "573200000009"); assert.equal(w.cuerpo.text.body, "Con gusto.");
  assert.match(i.url, /graph\.instagram\.com\/v[\d.]+\/222\/messages/); assert.deepEqual(i.cuerpo.recipient, { id: "ig-1" });
  assert.equal(t.cuerpo.recipient, "tk-conv"); assert.equal(t.cabeceras["Access-Token"], "tt");
  assert.deepEqual(crm.listarConversaciones().map(c => c.nombre).sort(), ["Nombre IG", "Persona Demo", "cliente_tk"].sort());
});
test("rechaza firmas inválidas y no guarda nada", async () => {
  for (const m of [wa("x"), ig("x"), tk("x")]) assert.equal(await llega(m, true), 401);
  assert.equal(crm.listarConversaciones().length, 0);
});
test("verificación de Meta", async () => {
  const u = t => `${base}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=77`;
  assert.equal(await (await fetch(u("verif"))).text(), "77"); assert.equal((await fetch(u("no"))).status, 403);
});
test("un mensaje reintentado se responde una sola vez", async () => {
  await llega(wa("hola", undefined, "igual")); await llega(wa("hola", undefined, "igual"));
  assert.equal(enviados.length, 1);
});
test("varios mensajes seguidos producen una sola respuesta", async () => {
  const ms = [wa("hola"), wa("necesito"), wa("impermeabilizar")].map(m => peticion(m));
  config.esperaRespuestaMs = 60; for (const [r, o] of ms) await fetch(base + r, o); await enReposo(); config.esperaRespuestaMs = 5;
  assert.equal(enviados.length, 1); assert.equal(alModelo.find(m => m.quien === "atencion").messages[0].content, "hola\nnecesito\nimpermeabilizar");
});
test("cotización: precios del catálogo, queda en revisión, se envía desde el panel", async () => {
  pideCotizacion([{ productoId: "sello-gal", cantidad: 3 }], { datos: { nombre: "Ana" }, fin: p => { assert.match(resultado(p).content, /357\.000/); return texto("Un asesor la revisa."); } });
  await llega(wa("quiero 3 galones"));
  const [c] = cots();
  assert.equal(c.numero, "CW-0001"); assert.equal(c.estado, "Borrador"); assert.equal(totales(c).total, 357000); assert.equal(c.cliente.contacto, "Ana");
  assert.equal(enviados.length, 1); assert.ok(tareas().some(t => t.titulo === "Revisar y enviar CW-0001"));
  assert.equal((await fetch(`${base}/c/${c.token}.pdf`)).status, 404);
  assert.equal((await panel(`cotizacion/${c.id}/editar`, { items: [{ ...c.items[0], desc: 10 }] })).estado, 200);
  assert.equal((await panel(`cotizacion/${c.id}/enviar`, {})).estado, 200);
  const doc = enviados.at(-1).cuerpo; assert.equal(doc.type, "document"); assert.match(doc.document.caption, /321\.300/);
  assert.equal(cots()[0].estado, "Enviada"); assert.equal(crm.prospecto(conv().prospecto).etapa, "Cotizado"); assert.ok(!tareas().some(t => /Revisar/.test(t.titulo)));
  const pub = await fetch(`${base}/c/${c.token}.pdf`); assert.equal(pub.headers.get("content-type"), "application/pdf"); assert.match(await pub.text(), /^%PDF/);
  assert.equal((await panel(`cotizacion/${c.id}/enviar`, {})).estado, 409);

  guion.atencion.push(() => usa("registrar_aceptacion", { numero: "CW-0001" }), () => texto("Gracias."));
  await llega(wa("la acepto"));
  assert.equal(cots()[0].estado, "Aprobada"); assert.equal(crm.prospecto(conv().prospecto).etapa, "Negociación"); assert.ok(tareas().some(t => t.titulo === "Confirmar pedido de CW-0001"));
});
test("modo automático: respeta el tope, el crédito y los epóxicos", async () => {
  Object.assign(config.cotizacion, { modo: "automatica", topeAutomatico: 400000 });
  pideCotizacion([{ productoId: "sello-gal", cantidad: 1 }]); await llega(ig("uno"));
  assert.equal(cots()[0].estado, "Enviada"); assert.match(enviados.at(-1).cuerpo.message.text, new RegExp(`https://x\\.test/c/${cots()[0].token}\\.pdf`));
  for (const [items, extra] of [[[{ productoId: "sello-gal", cantidad: 9 }]], [[{ productoId: "epox", cantidad: 1 }]], [[{ productoId: "sello-gal", cantidad: 1 }], { formaPago: "Crédito" }]]) { pideCotizacion(items, extra); await llega(ig("otro")); }
  assert.deepEqual(cots().map(c => c.estado).sort(), ["Borrador", "Borrador", "Borrador", "Enviada"]);
});
test("corregir un borrador lo reemplaza; corregir una enviada crea otra", async () => {
  pideCotizacion([{ productoId: "sello-gal", cantidad: 1 }]); await llega(wa("a"));
  pideCotizacion([{ productoId: "sello-gal", cantidad: 2 }], { corrige: "CW-0001" }); await llega(wa("b"));
  assert.equal(cots().length, 1); assert.equal(cots()[0].items[0].cantidad, 2);
  await panel(`cotizacion/${cots()[0].id}/enviar`, {});
  pideCotizacion([{ productoId: "sello-gal", cantidad: 5 }], { corrige: "CW-0001" }); await llega(wa("c"));
  assert.deepEqual(cots().map(c => [c.numero, c.estado]).sort(), [["CW-0001", "Perdida"], ["CW-0002", "Borrador"]]);
});
test("productos inexistentes o inactivos y cantidades raras no crean cotización", async () => {
  for (const it of [{ productoId: "viejo", cantidad: 1 }, { productoId: "inventado", cantidad: 1 }, { productoId: "sello-gal", cantidad: -4 }]) {
    guion.atencion.push(() => usa("solicitar_cotizacion", { detalle: "x", nombre: null, empresa: null, nit: null, ciudad: null, email: null }), p => { assert.match(resultado(p).content, /No se creó/); return texto("ok"); });
    guion.cotizador.push(() => usa("crear_cotizacion", { items: [it], formaPago: "Contado", observaciones: "", corrigeNumero: null }), p => { assert.equal(resultado(p).is_error, true); return texto("No existe."); });
    await llega(wa("x"));
  }
  assert.equal(cots().length, 0);
});
test("precio especial solo con el número de WhatsApp del cliente; nunca viaja el costo", async () => {
  const busca = p => { const r = JSON.parse(resultado(p).content); assert.ok(!resultado(p).content.includes("12345")); return Object.fromEntries(r.map(x => [x.productoId, x.precioContadoSinIva])); };
  let cli, otro;
  guion.atencion.push(() => usa("buscar_productos", { consulta: "ocean seal" }), p => { cli = busca(p); return texto("a"); }); await llega(wa("precio", "573100000001"));
  guion.atencion.push(() => usa("buscar_productos", { consulta: "ocean seal" }), p => { otro = busca(p); return texto("b"); }); await llega(ig("soy Obras Demo, NIT 900, tel 3100000001"));
  assert.deepEqual(cli, { "sello-gal": 90000, "sello-cun": 400000 }); assert.deepEqual(otro, { "sello-gal": 100000, "sello-cun": 450000 });
  assert.ok(!JSON.stringify(docs.list("productos")).includes("12345"));
});
test("el nombre comercial de la familia encuentra el producto del catálogo", () => {
  docs.set("productos", "lx", { categoria: "GMLATEX", presentacion: "Galón", precio: 1 });
  assert.deepEqual(buscarProductos("latex bonding").map(p => p.id), ["lx"]); assert.match(resumenCatalogo(), /GMLATEX \(GMI; LATEX BONDING/);
  db.exec("DELETE FROM docs WHERE id='lx'");
});
test("no ve cotizaciones de otra conversación", async () => {
  pideCotizacion([{ productoId: "sello-gal", cantidad: 1 }]); await llega(wa("a")); await panel(`cotizacion/${cots()[0].id}/enviar`, {});
  guion.atencion.push(() => usa("registrar_aceptacion", { numero: "CW-0001" }), p => { assert.equal(resultado(p).is_error, true); return texto("No la encuentro."); });
  await llega(ig("acepto la CW-0001")); assert.equal(cots()[0].estado, "Enviada");
});
test("pasa a humano, se despide y deja de responder hasta que lo devuelven", async () => {
  guion.atencion.push(() => usa("pasar_a_humano", { motivo: "Reclamo" }), () => texto("Un asesor sigue por aquí."));
  await llega(wa("quiero hablar con alguien")); assert.equal(enviados.length, 1); assert.equal(conv().modo, "humano"); assert.equal(tareas()[0].detalle, "Reclamo");
  await llega(wa("¿aló?")); assert.equal(enviados.length, 1);
  await panel(`conversacion/${conv().id}/modo`, { modo: "agente" }); await enReposo(); assert.equal(enviados.length, 2);
});
test("si un asesor toma el chat mientras el agente piensa, la respuesta se descarta", async () => {
  let soltar; canal.trabarModelo = new Promise(r => soltar = r);
  const [r, o] = peticion(wa("hola")); await fetch(base + r, o); while (!alModelo.some(m => m.quien === "atencion")) await new Promise(x => setTimeout(x, 5));
  await panel(`conversacion/${conv().id}/enviar`, { texto: "Yo atiendo" }); soltar(); await enReposo();
  assert.deepEqual(enviados.map(e => e.cuerpo.text.body), ["Yo atiendo"]);
});
test("un asesor que responde desde la app de Instagram silencia al agente; el eco propio no", async () => {
  await llega(ig("hola")); const mio = enviados[0];
  await llega(ig(mio.cuerpo.message.text, { is_echo: true, mid: "ext-propio" }, "222", "ig-1")); assert.equal(conv().modo, "agente");
  await llega(ig("Hola, soy asesor", { is_echo: true }, "222", "ig-1")); assert.equal(conv().modo, "humano");
});
test("rechazo del modelo o caída del canal: tarea para una persona, sin inventar respuesta", async () => {
  guion.atencion.push(() => ({ stop_reason: "refusal" })); await llega(wa("x"));
  assert.equal(enviados.length, 0); assert.equal(conv().modo, "humano"); assert.equal(tareas().length, 1);
  canal.falla = true; await llega(ig("hola"));
  const c = crm.listarConversaciones().find(x => x.canal === "instagram"); assert.equal(c.modo, "humano"); assert.equal(crm.historial(c.id).at(-1).estado, "fallido");
});
test("el CRM llena la ficha, no pisa lo corregido por una persona y no cierra ventas", async () => {
  guion.crm.push(() => texto(JSON.stringify({ ...FICHA, nombre: "Luis", ciudad: "Cali", m2: 80, seguimiento: { titulo: "Llamar", fecha: "2999-01-01" } })));
  await llega(wa("soy Luis de Cali, 80 m2")); let p = crm.prospecto(conv().prospecto);
  assert.equal(p.nombre, "Luis"); assert.equal(p.m2, 80); assert.equal(p.etapa, "Contactado"); assert.ok(tareas().some(t => t.titulo === "Llamar" && t.vence === "2999-01-01"));
  await panel(`prospecto/${p.id}`, { ciudad: "Palmira", etapa: "Ganado" });
  guion.crm.push(() => texto(JSON.stringify({ ...FICHA, ciudad: "Cali", etapa: "Negociación" }))); await llega(wa("ok"));
  p = crm.prospecto(p.id); assert.equal(p.ciudad, "Palmira"); assert.equal(p.nombre, "Luis"); assert.equal(p.etapa, "Ganado");
});
test("fuera de la ventana de 24 horas el panel no envía", async () => {
  await llega(wa("hola")); db.exec("UPDATE conversaciones SET ultimo_cliente='2020-01-01T00:00:00Z'");
  const r = await panel(`conversacion/${conv().id}/enviar`, { texto: "x" }); assert.equal(r.estado, 409); assert.match(r.d.error, /24 h/);
});
test("notas de voz y límites de texto", async () => {
  const m = wa(""); const x = m.cuerpo.entry[0].changes[0].value.messages[0]; x.type = "audio"; delete x.text; x.audio = { id: "1" };
  await llega(m); assert.equal(crm.historial(conv().id)[0].texto, "[El cliente envió una nota de voz]");
  const t = partir("ñandú ".repeat(500), 1000, s => Buffer.byteLength(s)); assert.ok(t.length > 1 && t.every(s => Buffer.byteLength(s) <= 1000)); assert.equal(t.join(" "), "ñandú ".repeat(500).trim());
});
test("el panel exige clave y la cabecera propia", async () => {
  assert.equal((await fetch(`${base}/api/datos`)).status, 401); assert.equal((await fetch(base)).status, 401);
  assert.equal((await fetch(`${base}/api/importar`, { method: "POST", headers: auth, body: "{}" })).status, 403);
  assert.equal((await panel("datos")).d.productos, 3);
});
test("la petición al modelo no usa parámetros que el modelo rechaza", async () => {
  await llega(wa("hola")); const p = alModelo.find(m => m.quien === "atencion");
  assert.equal(p.fallbacks, "default"); assert.match(p.cabeceras.get("anthropic-beta"), /server-side-fallback/); assert.equal(p.messages.at(-1).role, "system");
  for (const k of ["temperature", "thinking", "tool_choice", "thread"]) assert.ok(!p[k], k);
});
