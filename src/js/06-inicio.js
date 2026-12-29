/* --------------------------------------------------------------- INICIO */
function vistaInicio(){
  const mes = hoy().slice(0,7);
  const ventasMes = S.ventas.filter(v=>v.estado!=="Anulada" && String(v.fecha).startsWith(mes));
  const totalMes = ventasMes.reduce((s,v)=>s+totales(v).total,0);
  const cotAbiertas = S.cotizaciones.filter(c=>c.estado==="Borrador"||c.estado==="Enviada");
  const cartera = S.ventas.reduce((s,v)=>s+saldo(v),0);
  const vencido = S.ventas.filter(v=>dias(v.vence||v.fecha,hoy())>0).reduce((s,v)=>s+saldo(v),0);
  const remPend = S.remisiones.filter(r=>r.estado==="Pendiente"||r.estado==="En ruta");
  const ocAb = S.ordenes.filter(o=>o.estado==="Emitida"||o.estado==="Confirmada");
  const sinProd = !S.productos.length;
  return `
  <section class="hero">
    <img class="simbolo" src="${MTL_SIMBOLO}" alt="">
    <div><span class="eyebrow">Panel comercial · ${fecha(hoy())}</span>
      <h1>Building better together</h1>
      <p>${esc(S.config.empresa||"Montlac Cap")} · distribución de la línea GMI de impermeabilizantes y morteros.${S.meName?` Hola, ${esc(S.meName.split(" ")[0])}.`:""}</p>
      <div class="acciones"><button class="btn btn-lime" data-nuevo="cot">Nueva cotización</button><button class="btn" data-go="atencion">Atender clientes</button>
        <button class="btn" data-nuevo="ven">Nueva venta</button><button class="btn" data-nuevo="rem">Nueva remisión</button></div></div>
  </section>
  ${sinProd?`<div class="notice n-warn" style="margin-bottom:14px">La lista de precios está vacía. Agrega productos en <b>Lista de precios</b>.</div>`:""}
  <div class="kpis">
    ${S.prospectos.length?`<button class="kpi kpi-b ${S.prospectos.some(porResponder)?"alert":""}" data-go="atencion"><span class="l">Clientes por responder</span><span class="v">${S.prospectos.filter(porResponder).length}</span><span class="s">WhatsApp, Instagram y TikTok</span></button>`:""}
    <div class="kpi"><div class="l">Ventas del mes</div><div class="v">${fmt$(totalMes)}</div><div class="s">${ventasMes.length} venta(s) con IVA</div></div>
    <div class="kpi"><div class="l">Cotizaciones abiertas</div><div class="v">${cotAbiertas.length}</div><div class="s">${fmt$(cotAbiertas.reduce((s,c)=>s+totales(c).total,0))}</div></div>
    <div class="kpi"><div class="l">Cartera total</div><div class="v">${fmt$(cartera)}</div><div class="s">por cobrar</div></div>
    <div class="kpi ${vencido>0?"alert":""}"><div class="l">Cartera vencida</div><div class="v">${fmt$(vencido)}</div><div class="s">${cartera?Math.round(vencido/cartera*100):0}% del total</div></div>
    <div class="kpi"><div class="l">Remisiones por entregar</div><div class="v">${remPend.length}</div><div class="s">pendientes o en ruta</div></div>
    <div class="kpi"><div class="l">Órdenes de compra abiertas</div><div class="v">${ocAb.length}</div><div class="s">${fmt$(ocAb.reduce((s,o)=>s+totales(o).total,0))}</div></div>
  </div>
  <div class="split" style="margin-top:16px">
    <section class="card"><div class="card-h"><h2>Remisiones por entregar</h2><button class="btn btn-sm spacer" data-go="rem">Ver todas</button></div>
      ${remPend.length?`<div class="tablewrap"><table><thead><tr><th>Remisión</th><th>Cliente</th><th>Transportador</th><th>Estado</th></tr></thead><tbody>
      ${remPend.slice(0,8).map(r=>`<tr class="click" data-go="rem" data-id="${esc(r.id)}"><td><span class="tag">${esc(r.numero)}</span></td><td>${esc(r.cliente?.nombre||"—")}</td>
        <td>${esc(r.transporte?.empresa||r.transporte?.conductor||"—")}${r.transporte?.placa?` <span class="tag">${esc(r.transporte.placa)}</span>`:""}</td><td>${pillEstado("rem",r.estado)}</td></tr>`).join("")}
      </tbody></table></div>`:`<div class="empty">No hay remisiones pendientes.</div>`}</section>
    <section class="card"><div class="card-h"><h2>Facturas vencidas</h2><button class="btn btn-sm spacer" data-go="cartera">Ir a cartera</button></div>
      ${(()=>{ const vv=S.ventas.filter(v=>saldo(v)>0&&dias(v.vence||v.fecha,hoy())>0).sort((a,b)=>String(a.vence).localeCompare(b.vence));
        return vv.length?`<div class="tablewrap"><table><thead><tr><th>Venta</th><th>Cliente</th><th class="r">Saldo</th><th class="r">Mora</th></tr></thead><tbody>
        ${vv.slice(0,8).map(v=>`<tr class="click" data-go="ven" data-id="${esc(v.id)}"><td><span class="tag">${esc(v.numero)}</span></td><td>${esc(v.cliente?.nombre||"—")}</td>
          <td class="r num">${fmt$(saldo(v))}</td><td class="r num up">${dias(v.vence,hoy())} d</td></tr>`).join("")}</tbody></table></div>`
        :`<div class="empty">Sin facturas vencidas.</div>`; })()}</section>
  </div>`;
}
CABLES.inicio = () => { $$("[data-nuevo]").forEach(b => b.onclick = () => { S.tab=b.dataset.nuevo; S.editTipo=S.tab; S.edit=nuevoDoc(S.tab); pintar(); }); };

