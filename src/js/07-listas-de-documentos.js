/* --------------------------------------------------------------- LISTAS DE DOCUMENTOS */
function vistaLista(tipo){
  const t=TIPOS[tipo], q=norm(S.f.q);
  let docs = [...S[t.col]].sort((a,b)=>String(b.numero).localeCompare(String(a.numero)));
  if(S.f.estado) docs = docs.filter(d => d.estado===S.f.estado || (tipo==="ven" && estadoPago(d)[0].startsWith(S.f.estado)));
  if(q) docs = docs.filter(d => norm([d.numero,d.cliente?.nombre,d.cliente?.nit,d.proveedor?.nombre,d.transporte?.empresa,d.transporte?.placa,d.factura,d.ordenCliente].join(" ")).includes(q));
  const estados = tipo==="ven" ? ["Activa","Anulada","Pagada","Por cobrar","Vencida"] : t.estados;
  const intro = { cot:"Ofertas a clientes con precios de la lista vigente.", ven:"Ventas facturadas. Las ventas a crédito alimentan la cartera.",
                  rem:"Control de despachos: transportador, estado de entrega y firma de recibido.", oc:"Pedidos de compra a proveedores (GMI) a precio de costo." }[tipo];
  return `
  <div class="pagehead"><div><h1>${t.plural}</h1><p>${intro}</p></div>
    <button class="btn btn-primary spacer" id="nuevo">Nueva ${t.titulo.toLowerCase()}</button></div>
  ${tipo==="rem"?kpisRem():""}
  <section class="card">
    <div class="card-b" style="padding-bottom:0"><div class="toolbar">
      <input type="search" id="f-q" placeholder="Buscar número, cliente, NIT, placa…" value="${esc(S.f.q)}">
      <select id="f-estado"><option value="">Todos los estados</option>${estados.map(e=>`<option ${S.f.estado===e?"selected":""}>${e}</option>`).join("")}</select>
      <span class="hint spacer">${docs.length} documento(s)</span></div></div>
    ${!S[t.col].length ? `<div class="empty"><b>Aún no hay ${t.plural.toLowerCase()}</b>Crea la primera con el botón «Nueva ${t.titulo.toLowerCase()}».</div>`
    : !docs.length ? `<div class="empty">Ningún documento coincide con el filtro.</div>`
    : `<div class="tablewrap"><table><thead><tr>${colsLista(tipo).map(c=>`<th class="${c[2]||""}">${c[0]}</th>`).join("")}</tr></thead><tbody>
      ${docs.map(d=>`<tr class="click" data-abrir="${esc(d.id)}">${colsLista(tipo).map(c=>`<td class="${c[2]||""}">${c[1](d)}</td>`).join("")}</tr>`).join("")}
      </tbody></table></div>`}
  </section>`;
}
function colsLista(tipo){
  const num = d => `<span class="tag">${esc(d.numero)}</span>`;
  const cli = d => `${esc(d.cliente?.nombre||"—")}${d.cliente?.nit?`<div class="hint">NIT ${esc(d.cliente.nit)}</div>`:""}`;
  if(tipo==="cot") return [["Número",num],["Fecha",d=>fecha(d.fecha)],["Cliente",cli],["Total",d=>fmt$(totales(d).total),"r num"],["Estado",d=>pillEstado(tipo,d.estado)],
    ["Envío",d=>{ const e=(d.envios||[]).slice(-1)[0]; return `${e?`<div class="hint">Enviada ${fecha(e.fecha)} a ${esc(e.a)}</div>`:""}${S.mcp?`<button class="btn btn-sm" data-enviar="${esc(d.id)}">${e?"Reenviar":"Enviar oferta"}</button>`:""}`; }]];
  if(tipo==="ven") return [["Número",num],["Fecha",d=>fecha(d.fecha)],["Cliente",cli],["Pago",d=>`${esc(d.formaPago)}${d.formaPago==="Crédito"?`<div class="hint">vence ${fecha(d.vence)}</div>`:""}`],
    ["Total",d=>fmt$(totales(d).total),"r num"],["Saldo",d=>fmt$(saldo(d)),"r num"],["Estado",d=>{const [l,c]=estadoPago(d);return `<span class="pill ${c}"><i></i>${l}</span>`;}],
    ["Remisión",d=>{const r=remisionesDeVenta(d);return r.length?r.map(x=>`<span class="tag">${esc(x.numero)}</span>`).join(" "):`<span class="hint">Sin remisión</span>`;}]];
  if(tipo==="rem") return [["Número",num],["Fecha",d=>fecha(d.fecha)],["Cliente",cli],["Venta",d=>{const v=S.ventas.find(x=>x.id===d.ventaId);return v?`<span class="tag">${esc(v.numero)}</span>`:"—";}],
    ["Transportador",d=>`${esc(d.transporte?.empresa||"—")}<div class="hint">${esc([d.transporte?.conductor,d.transporte?.placa].filter(Boolean).join(" · "))}</div>`],
    ["Unidades",d=>fmtN((d.items||[]).reduce((s,i)=>s+n0(i.cantidad),0)),"r num"],["Entrega",d=>d.fechaEntrega?fecha(d.fechaEntrega):"—"],["Estado",d=>pillEstado(tipo,d.estado)+(d.recepcion?.firma?` <span class="pill p-ok">Firmada</span>`:"")]];
  return [["Número",num],["Fecha",d=>fecha(d.fecha)],["Proveedor",d=>esc(d.proveedor?.nombre||"—")],["Entrega",d=>fecha(d.entrega)],["Total",d=>fmt$(totales(d).total),"r num"],["Estado",d=>pillEstado(tipo,d.estado)]];
}
function kpisRem(){
  const c = e => S.remisiones.filter(r=>r.estado===e).length;
  const ventasSin = S.ventas.filter(v=>v.estado!=="Anulada" && !remisionesDeVenta(v).length).length;
  return `<div class="kpis" style="margin-bottom:14px">
    <div class="kpi ${c("Pendiente")?"alert":""}"><div class="l">Pendientes de despacho</div><div class="v">${c("Pendiente")}</div></div>
    <div class="kpi"><div class="l">En ruta</div><div class="v">${c("En ruta")}</div></div>
    <div class="kpi"><div class="l">Entregadas</div><div class="v">${c("Entregada")}</div></div>
    <div class="kpi"><div class="l">Ventas sin remisión</div><div class="v">${ventasSin}</div></div></div>`;
}
function cablearLista(){
  const tipo=S.tab;
  $("#nuevo").onclick = () => { S.editTipo=tipo; S.edit=nuevoDoc(tipo); pintar(); window.scrollTo(0,0); };
  const q=$("#f-q"); if(q) q.oninput = () => { S.f.q=q.value; pintar(); };
  const e=$("#f-estado"); if(e) e.onchange = () => { S.f.estado=e.value; pintar(); };
  $$("[data-enviar]").forEach(b => b.onclick = ev => { ev.stopPropagation(); const d=S[TIPOS[tipo].col].find(x=>x.id===b.dataset.enviar); if(!d) return;
    S.editTipo=tipo; S.edit=clone(d); S.confirmar=null; S.correo={ a:d.cliente?.email||"", cc:S.config.email||"" }; pintar(); window.scrollTo(0,0); });
  $$("[data-abrir]").forEach(tr => tr.onclick = () => { const d=S[TIPOS[tipo].col].find(x=>x.id===tr.dataset.abrir); if(d){ S.editTipo=tipo; S.edit=clone(d); S.confirmar=null; pintar(); window.scrollTo(0,0); } });
}

