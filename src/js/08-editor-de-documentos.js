/* --------------------------------------------------------------- EDITOR DE DOCUMENTOS */
function vistaEditor(){
  const tipo=S.editTipo, d=S.edit, t=TIPOS[tipo], tot=totales(d);
  const conPrecio = tipo!=="rem";
  return `
  <div class="pagehead">
    <button class="btn btn-sm" id="volver">← ${t.plural}</button>
    <div><span class="eyebrow">${t.titulo}</span><h1>${esc(d.numero)}</h1></div>
    <div class="spacer row">
      ${!d._nuevo?`<button class="btn" id="pdf">Descargar PDF</button>`:""}
      ${!d._nuevo&&S.mcp?`<button class="btn ${tipo==="cot"?"btn-lime":""}" id="correo">${tipo==="cot"?"Enviar oferta":"Enviar por correo"}</button>`:""}
      ${tipo==="cot"&&!d._nuevo?`<button class="btn btn-lime" id="a-venta">Convertir en venta</button>`:""}
      ${tipo==="ven"&&!d._nuevo&&d.estado!=="Anulada"?`<button class="btn btn-lime" id="a-rem">Crear remisión</button>`:""}
      <button class="btn btn-primary" id="guardar">Guardar</button>
    </div>
  </div>
  ${bloqueCorreo(tipo,d)}
  ${S.confirmar==="borrar"?`<div class="confirm" style="margin-bottom:12px">¿Eliminar ${esc(d.numero)} definitivamente?
     <button class="btn btn-sm btn-danger" id="si-borrar">Eliminar</button><button class="btn btn-sm" id="no-borrar">Cancelar</button></div>`:""}
  <div class="stack">
    <div class="split">
      <section class="card"><div class="card-h"><h2>${tipo==="oc"?"Proveedor":"Cliente"}</h2></div><div class="card-b stack">
        ${tipo==="oc"?bloqueProveedor(d):bloqueCliente(d)}
      </div></section>
      <section class="card"><div class="card-h"><h2>Datos del documento</h2></div><div class="card-b stack">
        ${bloqueDatos(tipo,d)}
      </div></section>
    </div>
    ${(tipo==="rem"||tipo==="oc"||tipo==="cot")?`<section class="card"><div class="card-h"><h2>Transportador</h2>
        ${tipo==="cot"?`<span class="hint">Opcional: si el flete va por cuenta del cliente</span>`:""}</div><div class="card-b stack">${bloqueTransp(d)}</div></section>`:""}
    ${bloqueAdjuntos(tipo,d)}
    <section class="card"><div class="card-h"><h2>Productos</h2><span class="hint spacer">${tipo==="oc"?"Precios a costo":tipo==="rem"?"Cantidades despachadas":"Precios de la lista vigente, antes de IVA"}</span></div>
      <div class="card-b stack">
        <div class="row"><select id="add-prod" style="flex:1;min-width:220px">${opcionesProductos(d,tipo)}
        </select><button class="btn" id="add-libre">Línea libre</button></div>
        ${!d.items.length?`<div class="empty">Aún no hay productos. Elígelos de la lista de precios.</div>`:`
        <div class="tablewrap"><table class="items"><thead><tr><th>Producto</th><th>Presentación</th><th class="r">Cant.</th>
          ${conPrecio?`<th class="r">Precio unit.</th><th class="r">Desc. %</th><th class="r">Total</th>`:`<th>Rend. m²</th>`}<th></th></tr></thead><tbody>
          ${d.items.map((it,i)=>`<tr>
            <td style="min-width:170px"><input type="text" id="it-d-${i}" data-i="${i}" data-k="descripcion" value="${esc(it.descripcion)}"></td>
            <td style="min-width:120px"><input type="text" id="it-p-${i}" data-i="${i}" data-k="presentacion" value="${esc(it.presentacion)}"></td>
            <td class="r"><input class="w-qty" type="number" min="0" step="1" id="it-c-${i}" data-i="${i}" data-k="cantidad" value="${esc(it.cantidad)}"></td>
            ${conPrecio?`<td class="r"><input class="w-prc" type="number" min="0" step="1" id="it-v-${i}" data-i="${i}" data-k="precio" value="${esc(Math.round(n0(it.precio)))}">
                ${precioCambio(it,tipo)}</td>
              <td class="r"><input class="w-pct" type="number" min="0" max="100" step="0.5" id="it-x-${i}" data-i="${i}" data-k="desc" value="${esc(it.desc)}"></td>
              <td class="r num" id="it-t-${i}">${fmt$(n0(it.cantidad)*n0(it.precio)*(1-n0(it.desc)/100))}</td>`
              :`<td>${esc(it.rendimiento||"—")}</td>`}
            <td><button class="btn btn-x" data-quitar="${i}" aria-label="Quitar línea">×</button></td></tr>`).join("")}
        </tbody></table></div>`}
        ${conPrecio?`<div class="totals" id="totales">${htmlTotales(tot)}</div>`:""}
        ${conPrecio && d.items.some(it=>{const p=S.productos.find(x=>x.id===it.productoId);return p&&/EP\b|EPOXY/i.test(p.categoria);})?
          `<div class="notice n-info">${esc(S.config.notaEpoxicos)}</div>`:""}
      </div></section>
    ${tipo==="ven"?avisoCredito(d):""}
    ${tipo==="rem"?bloqueRecepcion(d):""}
    ${tipo==="ven"&&!d._nuevo?bloqueAbonos(d):""}
    <section class="card"><div class="card-b stack">
      <label class="f"><span>Observaciones</span><textarea id="d-obs">${esc(d.observaciones)}</textarea></label>
      ${!d._nuevo?`<div class="row"><span class="hint">Creado ${fecha(d.creado)}</span><button class="btn btn-sm btn-danger spacer" id="borrar">Eliminar documento</button></div>`:""}
    </div></section>
  </div>`;
}
function precioCambio(it, tipo){
  const p=S.productos.find(x=>x.id===it.productoId); if(!p) return "";
  const ref = tipo==="oc" ? n0(p.costo) : precioCliente(p, S.edit?.clienteId, esCredito(tipo, S.edit));
  return (Math.round(ref)!==Math.round(n0(it.precio)) ? `<div class="hint">${tipo!=="oc"&&ref!==n0(p.precio)?"Precio cliente":"Lista"}: ${fmt$(ref)}</div>` : "")
    + (it.precioOC ? `<div class="hint up">En la OC: ${fmt$(it.precioOC)}</div>` : "");
}
function htmlTotales(t){
  return `<div><span>Subtotal</span><span class="num">${fmt$(t.bruto)}</span></div>
    ${t.desc?`<div><span>Descuento</span><span class="num">− ${fmt$(t.desc)}</span></div>`:""}
    <div><span>Base gravable</span><span class="num">${fmt$(t.base)}</span></div>
    <div><span>IVA ${fmtN(t.ivaPct)}%</span><span class="num">${fmt$(t.iva)}</span></div>
    <div class="grand"><span>Total</span><span class="num">${fmt$(t.total)}</span></div>`;
}
function bloqueCliente(d){
  const c=d.cliente||{};
  return `<label class="f"><span>Cliente registrado</span><select id="d-cli"><option value="">— Escribir datos manualmente —</option>
      ${[...S.clientes].sort((a,b)=>String(a.nombre).localeCompare(b.nombre)).map(x=>`<option value="${esc(x.id)}" ${d.clienteId===x.id?"selected":""}>${esc(x.nombre)}${x.nit?" · "+esc(x.nit):""}</option>`).join("")}</select></label>
    <div class="g2">
      <label class="f span2"><span>Razón social</span><input type="text" id="c-nombre" data-c="nombre" value="${esc(c.nombre)}"></label>
      <label class="f"><span>NIT / CC</span><input type="text" id="c-nit" data-c="nit" value="${esc(c.nit)}"></label>
      <label class="f"><span>Ciudad</span><input type="text" id="c-ciudad" data-c="ciudad" value="${esc(c.ciudad)}"></label>
      <label class="f"><span>Contacto</span><input type="text" id="c-contacto" data-c="contacto" value="${esc(c.contacto)}"></label>
      <label class="f"><span>Cargo</span><input type="text" id="c-cargo" data-c="cargo" value="${esc(c.cargo)}"></label>
      <label class="f"><span>Teléfono</span><input type="tel" id="c-tel" data-c="telefono" value="${esc(c.telefono)}"></label>
      <label class="f"><span>Correo</span><input type="email" id="c-email" data-c="email" value="${esc(c.email)}"></label>
      <label class="f span2"><span>Dirección</span><input type="text" id="c-dir" data-c="direccion" value="${esc(c.direccion)}"></label>
    </div>
    ${!d.clienteId&&c.nombre?`<button class="btn btn-sm" id="cli-guardar" style="align-self:flex-start">Guardar como cliente nuevo</button>`:""}
    ${d.clienteId?carteraMini(d.clienteId):""}`;
}
function avisoCredito(d){
  if(d.formaPago!=="Crédito" || !d.clienteId || d.estado==="Anulada") return "";
  const e=estudioDe(d.clienteId), dec=e?.decision||{}, tot=totales(d).total;
  const otros=S.ventas.filter(v=>v.clienteId===d.clienteId && v.id!==d.id).reduce((s,v)=>s+saldo(v),0);
  if(dec.estado!=="Aprobado") return `<div class="notice n-warn">Este cliente no tiene crédito aprobado (${esc(dec.estado||"sin estudio")}). El crédito es opcional: puedes venderle de contado o
    <button class="btn btn-sm" data-go-cred="${esc(d.clienteId)}">abrir su estudio de crédito</button>.</div>`;
  const disp=n0(dec.cupo)-otros;
  if(tot>disp) return `<div class="notice n-danger">La venta (${fmt$(tot)}) supera el cupo disponible: aprobado ${fmt$(dec.cupo)}, utilizado ${fmt$(otros)}, disponible ${fmt$(Math.max(0,disp))}.</div>`;
  if(n0(d.plazo)>n0(dec.plazo)) return `<div class="notice n-warn">El plazo de la venta (${d.plazo} días) es mayor al aprobado para el cliente (${dec.plazo} días).</div>`;
  return `<div class="notice n-ok">Crédito aprobado: cupo ${fmt$(dec.cupo)} a ${dec.plazo} días. Disponible después de esta venta: ${fmt$(disp-tot)}.</div>`;
}
function carteraMini(clienteId){
  const vs=S.ventas.filter(v=>v.clienteId===clienteId);
  const s=vs.reduce((a,v)=>a+saldo(v),0), venc=vs.filter(v=>dias(v.vence||v.fecha,hoy())>0).reduce((a,v)=>a+saldo(v),0);
  const cli=S.clientes.find(c=>c.id===clienteId);
  if(!s) return `<div class="notice n-ok">Cliente sin saldo pendiente en cartera.</div>`;
  const exc = cli?.cupo && s>n0(cli.cupo);
  return `<div class="notice ${venc>0||exc?"n-danger":"n-info"}">Cartera: saldo ${fmt$(s)}${venc>0?`, vencido ${fmt$(venc)}`:""}${exc?` · supera el cupo de ${fmt$(cli.cupo)}`:""}.</div>`;
}
function bloqueProveedor(d){
  const p=d.proveedor||{};
  return `<div class="g2">
    <label class="f span2"><span>Proveedor</span><input type="text" id="p-nombre" data-p="nombre" value="${esc(p.nombre)}"></label>
    <label class="f"><span>NIT</span><input type="text" id="p-nit" data-p="nit" value="${esc(p.nit)}"></label>
    <label class="f"><span>Contacto</span><input type="text" id="p-contacto" data-p="contacto" value="${esc(p.contacto)}"></label>
    <label class="f"><span>Teléfono</span><input type="tel" id="p-tel" data-p="telefono" value="${esc(p.telefono)}"></label>
    <label class="f"><span>Correo</span><input type="email" id="p-email" data-p="email" value="${esc(p.email)}"></label></div>`;
}
function bloqueTransp(d){
  const t=d.transporte||{};
  return `<label class="f"><span>Transportador registrado</span><select id="d-tr"><option value="">— Sin transportador / escribir datos —</option>
      ${[...S.transportadores].sort((a,b)=>String(a.empresa).localeCompare(b.empresa)).map(x=>`<option value="${esc(x.id)}" ${d.transportadorId===x.id?"selected":""}>${esc(x.empresa||x.conductor)}${x.placa?" · "+esc(x.placa):""}</option>`).join("")}</select></label>
    <div class="g4">
      <label class="f"><span>Empresa</span><input type="text" id="t-emp" data-t="empresa" value="${esc(t.empresa)}"></label>
      <label class="f"><span>Conductor</span><input type="text" id="t-cond" data-t="conductor" value="${esc(t.conductor)}"></label>
      <label class="f"><span>Cédula</span><input type="text" id="t-cc" data-t="cedula" value="${esc(t.cedula)}"></label>
      <label class="f"><span>Teléfono</span><input type="tel" id="t-tel" data-t="telefono" value="${esc(t.telefono)}"></label>
      <label class="f"><span>Placa</span><input type="text" id="t-placa" data-t="placa" value="${esc(t.placa)}"></label>
      <label class="f"><span>Vehículo</span><input type="text" id="t-veh" data-t="vehiculo" value="${esc(t.vehiculo)}"></label>
      ${S.editTipo==="rem"?`<label class="f"><span>Guía / manifiesto</span><input type="text" id="d-guia" value="${esc(S.edit.guia)}"></label>
      <label class="f"><span>Valor flete</span><input type="number" min="0" id="d-flete" value="${esc(S.edit.flete)}"></label>`:""}
    </div>`;
}
function bloqueDatos(tipo,d){
  const est = `<label class="f"><span>Estado</span><select id="d-estado">${TIPOS[tipo].estados.map(e=>`<option ${d.estado===e?"selected":""}>${e}</option>`).join("")}</select></label>`;
  const fch = `<label class="f"><span>Fecha</span><input type="date" id="d-fecha" value="${esc(d.fecha)}"></label>`;
  if(tipo==="cot") return `<div class="g2">${fch}<label class="f"><span>Validez (días)</span><input type="number" min="1" id="d-validez" value="${esc(d.validez)}"></label>${est}
      <label class="f"><span>Vence la oferta</span><input type="text" disabled value="${fecha(sumarDias(d.fecha,d.validez))}"></label></div>`;
  if(tipo==="ven") return `<div class="g2">${fch}${est}
      <label class="f"><span>Forma de pago</span><select id="d-forma"><option ${d.formaPago==="Crédito"?"selected":""}>Crédito</option><option ${d.formaPago==="Contado"?"selected":""}>Contado</option></select></label>
      <label class="f"><span>Plazo (días, máx. ${PLAZO_MAX})</span><input type="number" min="0" max="${PLAZO_MAX}" id="d-plazo" value="${esc(d.plazo)}" ${d.formaPago==="Contado"?"disabled":""}></label>
      <label class="f"><span>Vencimiento</span><input type="date" id="d-vence" value="${esc(d.vence)}" ${d.formaPago==="Contado"?"disabled":""}></label>
      <label class="f"><span>N.º factura electrónica</span><input type="text" id="d-factura" value="${esc(d.factura)}" placeholder="Opcional"></label>
      <label class="f span2"><span>Orden de compra del cliente</span><input type="text" id="d-occ" value="${esc(d.ordenCliente)}" placeholder="Opcional"></label></div>
      ${d.cotizacionId?`<p class="hint">Generada desde la cotización <span class="tag">${esc((S.cotizaciones.find(c=>c.id===d.cotizacionId)||{}).numero||d.cotizacionId)}</span></p>`:""}`;
  if(tipo==="rem") return `<div class="g2">${fch}${est}
      <label class="f span2"><span>Venta asociada</span><select id="d-venta"><option value="">— Sin venta asociada —</option>
        ${[...S.ventas].filter(v=>v.estado!=="Anulada").sort((a,b)=>String(b.numero).localeCompare(a.numero)).map(v=>`<option value="${esc(v.id)}" ${d.ventaId===v.id?"selected":""}>${esc(v.numero)} · ${esc(v.cliente?.nombre||"")}</option>`).join("")}</select></label>
      <label class="f span2"><span>Dirección de entrega</span><input type="text" id="d-dirent" value="${esc(d.direccionEntrega)}" placeholder="Si es distinta a la del cliente"></label>
      <label class="f"><span>Fecha de entrega</span><input type="date" id="d-fent" value="${esc(d.fechaEntrega)}"></label>
      <label class="f"><span>Recibido por</span><input type="text" id="d-rec" value="${esc(d.recibidoPor)}"></label>
      <label class="f"><span>C.C. de quien recibe</span><input type="text" id="d-reccc" value="${esc(d.recibidoCc)}"></label></div>`;
  return `<div class="g2">${fch}${est}
      <label class="f"><span>Fecha de entrega</span><input type="date" id="d-entrega" value="${esc(d.entrega)}"></label>
      <label class="f"><span>Condiciones de pago</span><input type="text" id="d-cond" value="${esc(d.condiciones)}"></label>
      <label class="f span2"><span>Lugar de entrega</span><input type="text" id="d-lugar" value="${esc(d.lugarEntrega)}"></label></div>`;
}
function bloqueAbonos(d){
  const tot=totales(d).total, pag=pagado(d), [l,c]=estadoPago(d);
  return `<section class="card"><div class="card-h"><h2>Pagos y abonos</h2><span class="pill ${c} spacer"><i></i>${l}</span></div><div class="card-b stack">
    ${d.formaPago==="Contado"?`<div class="notice n-ok">Venta de contado: se registra como pagada.</div>`:`
    <div class="g3"><div class="contact"><span class="hint">Total</span><b>${fmt$(tot)}</b></div><div class="contact"><span class="hint">Abonado</span><b>${fmt$(pag)}</b></div><div class="contact"><span class="hint">Saldo</span><b>${fmt$(saldo(d))}</b></div></div>
    ${(d.abonos||[]).length?`<div class="tablewrap"><table><thead><tr><th>Fecha</th><th>Medio</th><th>Referencia</th><th class="r">Valor</th><th></th></tr></thead><tbody>
      ${d.abonos.map((a,i)=>`<tr><td>${fecha(a.fecha)}</td><td>${esc(a.medio)}</td><td>${esc(a.ref||"—")}</td><td class="r num">${fmt$(a.valor)}</td>
      <td><button class="btn btn-x" data-quitar-abono="${i}" aria-label="Quitar abono">×</button></td></tr>`).join("")}</tbody></table></div>`:""}
    <p class="hint">Registra los pagos en <b>Cartera</b> o aquí; se guardan al presionar Guardar.</p>
    ${formAbono("ab")}`}
  </div></section>`;
}
function formAbono(p){
  return `<div class="g4">
    <label class="f"><span>Fecha</span><input type="date" id="${p}-fecha" value="${hoy()}"></label>
    <label class="f"><span>Valor</span><input type="number" min="0" id="${p}-valor" placeholder="0"></label>
    <label class="f"><span>Medio</span><select id="${p}-medio"><option>Transferencia</option><option>Consignación</option><option>Efectivo</option><option>Cheque</option><option>Nota crédito</option></select></label>
    <label class="f"><span>Referencia</span><input type="text" id="${p}-ref" placeholder="Opcional"></label></div>
    <div class="row"><button class="btn btn-lime btn-sm" id="${p}-add">Registrar abono</button></div>`;
}
function leerAbono(p){
  const v=n0($("#"+p+"-valor")?.value);
  if(v<=0){ toast("Escribe el valor del abono."); return null; }
  return { fecha:$("#"+p+"-fecha").value||hoy(), valor:v, medio:$("#"+p+"-medio").value, ref:$("#"+p+"-ref").value.trim() };
}
function refrescarTotales(){
  const el=$("#totales"); if(el) el.innerHTML=htmlTotales(totales(S.edit));
  S.edit.items.forEach((it,i)=>{ const c=$("#it-t-"+i); if(c) c.textContent=fmt$(n0(it.cantidad)*n0(it.precio)*(1-n0(it.desc)/100)); });
}
function cablearEditor(){
  const d=S.edit, tipo=S.editTipo, t=TIPOS[tipo];
  $("#volver").onclick = () => { S.edit=null; S.confirmar=null; S.correo=null; S.lectura=null; S.recep=null; FIRMA={ trazos:[], actual:null }; pintar(); };
  const co=$("#correo"); if(co) co.onclick = () => { S.correo={ a:d.recepcion?.email||d.cliente?.email||d.proveedor?.email||"", cc:S.config.email||"" }; pintar(); window.scrollTo(0,0); };
  cablearAdjuntos(tipo, d); cablearCorreo(tipo, d); if(tipo==="rem") cablearRecepcion(d);
  const bind = (id, fn, ev="input") => { const el=$("#"+id); if(el) el.addEventListener(ev, () => fn(el)); };
  bind("d-fecha", el => { d.fecha=el.value; if(tipo==="ven"&&d.formaPago==="Crédito"){ d.vence=sumarDias(d.fecha,d.plazo); const v=$("#d-vence"); if(v) v.value=d.vence; } }, "change");
  bind("d-estado", el => d.estado=el.value, "change");
  bind("d-obs", el => d.observaciones=el.value);
  bind("d-validez", el => { d.validez=n0(el.value); pintar(); }, "change");
  bind("d-forma", el => { d.formaPago=el.value; if(d.formaPago==="Contado"){ d.plazo=0; d.vence=d.fecha; } else { d.plazo=d.plazo||30; d.vence=sumarDias(d.fecha,d.plazo); }
    const antes=d.items.map(i=>i.precio).join(); repreciar(d, tipo); if(antes!==d.items.map(i=>i.precio).join()) toast(d.formaPago==="Crédito"?"Precios actualizados a la lista de crédito.":"Precios actualizados a la lista de contado.");
    pintar(); }, "change");
  bind("d-plazo", el => { if(n0(el.value)>PLAZO_MAX){ el.value=PLAZO_MAX; toast(`El plazo máximo de financiación es ${PLAZO_MAX} días.`); } d.plazo=clampPlazo(el.value); d.vence=sumarDias(d.fecha,d.plazo); const v=$("#d-vence"); if(v) v.value=d.vence; });
  bind("d-vence", el => d.vence=el.value, "change");
  bind("d-factura", el => d.factura=el.value);
  bind("d-occ", el => d.ordenCliente=el.value);
  bind("d-dirent", el => d.direccionEntrega=el.value);
  bind("d-fent", el => d.fechaEntrega=el.value, "change");
  bind("d-rec", el => d.recibidoPor=el.value);
  bind("d-reccc", el => d.recibidoCc=el.value);
  bind("d-guia", el => d.guia=el.value);
  bind("d-flete", el => d.flete=n0(el.value));
  bind("d-entrega", el => d.entrega=el.value, "change");
  bind("d-cond", el => d.condiciones=el.value);
  bind("d-lugar", el => d.lugarEntrega=el.value);
  bind("d-venta", el => {
    d.ventaId=el.value; const v=S.ventas.find(x=>x.id===el.value);
    if(v){ Object.assign(d, { clienteId:v.clienteId, cliente:clone(v.cliente) });
      if(!d.items.length) d.items = v.items.map(it=>({...clone(it)})); }
    pintar();
  }, "change");
  bind("d-cli", el => { const c=S.clientes.find(x=>x.id===el.value); Object.assign(d, snapCliente(c||null)); repreciar(d, tipo);
    if(tipo==="ven" && c && d.formaPago==="Crédito" && n0(c.plazo)){ d.plazo=clampPlazo(c.plazo); d.vence=sumarDias(d.fecha,d.plazo); }
    pintar(); }, "change");
  bind("d-tr",  el => { const x=S.transportadores.find(y=>y.id===el.value); Object.assign(d, snapTransp(x||null)); pintar(); }, "change");
  $$("[data-c]").forEach(el => el.oninput = () => { d.cliente[el.dataset.c]=el.value; });
  $$("[data-t]").forEach(el => el.oninput = () => { d.transporte[el.dataset.t]=el.value; });
  $$("[data-p]").forEach(el => el.oninput = () => { d.proveedor[el.dataset.p]=el.value; });
  const cg=$("#cli-guardar"); if(cg) cg.onclick = async () => {
    const c={ id:uid("cli"), ...clone(d.cliente), plazo:30, cupo:0, notas:"", creado:new Date().toISOString() };
    try{ await guardar("clientes", c.id, c); d.clienteId=c.id; toast("Cliente guardado."); pintar(); }catch(e){ toast(errMsg(e)); }
  };
  $$(".items [data-k]").forEach(el => el.oninput = () => {
    const it=d.items[+el.dataset.i], k=el.dataset.k;
    it[k] = ["cantidad","precio","desc"].includes(k) ? n0(el.value) : el.value; refrescarTotales();
  });
  $$("[data-quitar]").forEach(b => b.onclick = () => { d.items.splice(+b.dataset.quitar,1); pintar(); });
  const ap=$("#add-prod"); ap.onchange = () => {
    if(ap.value.startsWith("x:")){ const x=exclusivosDe(d.clienteId).find(e=>"x:"+e.id===ap.value); if(x){ d.items.push(itemExclusivo(x)); pintar(); } return; }
    const p=S.productos.find(x=>x.id===ap.value); if(p){ d.items.push(itemDesde(p,tipo,d.clienteId)); pintar(); } };
  $("#add-libre").onclick = () => { d.items.push({ productoId:"", descripcion:"", presentacion:"", cantidad:1, precio:0, desc:0 }); pintar(); };
  $$("[data-quitar-abono]").forEach(b => b.onclick = () => { d.abonos.splice(+b.dataset.quitarAbono,1); pintar(); });
  const aa=$("#ab-add"); if(aa) aa.onclick = () => { const a=leerAbono("ab"); if(a){ d.abonos=[...(d.abonos||[]),a]; pintar(); toast("Abono agregado. Presiona Guardar."); } };
  $("#guardar").onclick = () => guardarEditor().catch(()=>{});
  $$("[data-go-cred]").forEach(b => b.onclick = () => { S.edit=null; abrirEstudio(b.dataset.goCred); });
  const pdf=$("#pdf"); if(pdf) pdf.onclick = () => generarPDF(tipo, d);
  const b=$("#borrar"); if(b) b.onclick = () => { S.confirmar="borrar"; pintar(); window.scrollTo(0,0); };
  const sb=$("#si-borrar"); if(sb) sb.onclick = async () => { try{ await borrar(t.col, d.id); S.edit=null; S.confirmar=null; toast("Documento eliminado."); pintar(); }catch(e){ toast(errMsg(e)); } };
  const nb=$("#no-borrar"); if(nb) nb.onclick = () => { S.confirmar=null; pintar(); };
  const av=$("#a-venta"); if(av) av.onclick = async () => {
    try{ await guardarEditor(true); }catch(_){ return; }
    const v = { ...nuevoDoc("ven"), clienteId:d.clienteId, cliente:clone(d.cliente), items:clone(d.items), cotizacionId:d.id, observaciones:d.observaciones };
    const c=S.clientes.find(x=>x.id===d.clienteId); if(c&&n0(c.plazo)){ v.plazo=clampPlazo(c.plazo); v.vence=sumarDias(v.fecha,v.plazo); }
    if(d.estado!=="Aprobada"){ try{ await guardar("cotizaciones", d.id, limpiar({...d, estado:"Aprobada"})); }catch(_){} }
    S.tab="ven"; S.editTipo="ven"; S.edit=v; pintar(); window.scrollTo(0,0); toast("Revisa la venta y presiona Guardar.");
  };
  const ar=$("#a-rem"); if(ar) ar.onclick = async () => {
    try{ await guardarEditor(true); }catch(_){ return; }
    const r = { ...nuevoDoc("rem"), ventaId:d.id, clienteId:d.clienteId, cliente:clone(d.cliente), direccionEntrega:d.cliente?.direccion||"",
      items:d.items.map(it=>({ productoId:it.productoId, descripcion:it.descripcion, presentacion:it.presentacion, rendimiento:it.rendimiento||"", cantidad:it.cantidad, precio:it.precio, desc:it.desc })), observaciones:"" };
    S.tab="rem"; S.editTipo="rem"; S.edit=r; pintar(); window.scrollTo(0,0); toast("Elige el transportador y presiona Guardar.");
  };
}
function limpiar(d){ const o=clone(d); delete o._nuevo; delete o.id; return o; }
async function guardarEditor(silencioso){
  const d=S.edit, tipo=S.editTipo, t=TIPOS[tipo];
  if(tipo!=="oc" && !String(d.cliente?.nombre||"").trim()){ toast("Escribe o selecciona el cliente."); throw new Error("sin cliente"); }
  if(!d.items.length){ toast("Agrega al menos un producto."); throw new Error("sin items"); }
  if(d._nuevo){
    d.numero = siguienteNumero(tipo);
    if(S[t.col].some(x=>x.id===d.numero)) d.numero = siguienteNumero(tipo);
    d.id = d.numero;
  }
  d.ivaPct = n0(S.config.iva ?? 19);
  if(tipo==="ven" && d.formaPago==="Crédito"){ d.plazo=clampPlazo(d.plazo); if(dias(d.fecha,d.vence)>PLAZO_MAX) d.vence=sumarDias(d.fecha,PLAZO_MAX); }
  try{
    await guardar(t.col, d.id, limpiar(d));
    delete d._nuevo;
    if(!silencioso){ toast(`${t.titulo} ${d.numero} guardada.`); pintar(); }
  }catch(e){ toast(errMsg(e)); throw e; }
}
["cot","ven","rem","oc"].forEach(k => CABLES[k] = () => S.edit ? cablearEditor() : cablearLista());

