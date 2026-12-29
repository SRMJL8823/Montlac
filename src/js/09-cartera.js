/* --------------------------------------------------------------- CARTERA */
function porCliente(){
  const m = new Map();
  S.ventas.forEach(v => {
    const s=saldo(v); if(s<=0.5) return;
    const k=v.clienteId||("x:"+(v.cliente?.nit||v.cliente?.nombre));
    if(!m.has(k)) m.set(k,{ key:k, clienteId:v.clienteId, nombre:v.cliente?.nombre||"—", nit:v.cliente?.nit||"", ventas:[], b:[0,0,0,0,0], total:0, mora:0 });
    const g=m.get(k), dd=dias(v.vence||v.fecha,hoy());
    const idx = dd<=0?0 : dd<=30?1 : dd<=60?2 : dd<=90?3 : 4;
    g.b[idx]+=s; g.total+=s; g.mora=Math.max(g.mora,dd); g.ventas.push(v);
  });
  return [...m.values()].sort((a,b)=>b.mora-a.mora || b.total-a.total);
}
const BUCK = [["Por vencer","#54EE23"],["1–30 días","#03D9E0"],["31–60 días","#E0A030"],["61–90 días","#E0405A"],["Más de 90","#8A1030"]];
function vistaCartera(){
  const g=porCliente(), q=norm(S.f.q);
  const lista = q ? g.filter(x=>norm(x.nombre+" "+x.nit).includes(q)) : g;
  const tb=[0,0,0,0,0]; g.forEach(x=>x.b.forEach((v,i)=>tb[i]+=v)); const tot=tb.reduce((a,b)=>a+b,0);
  return `
  <div class="pagehead"><div><h1>Cartera</h1><p>Saldos de ventas a crédito por cliente, por edad de vencimiento.</p></div>
    <button class="btn spacer" id="csv">Exportar CSV</button></div>
  <div class="kpis" style="margin-bottom:14px">
    <div class="kpi"><div class="l">Cartera total</div><div class="v">${fmt$(tot)}</div><div class="s">${g.length} cliente(s)</div></div>
    ${BUCK.map(([l],i)=>`<div class="kpi ${i>=3&&tb[i]>0?"alert":""}"><div class="l">${l}</div><div class="v">${fmt$(tb[i])}</div><div class="s">${tot?Math.round(tb[i]/tot*100):0}%</div></div>`).join("")}
  </div>
  <section class="card">
    <div class="card-b stack" style="padding-bottom:0">
      ${tot?`<div class="aging">${tb.map((v,i)=>v?`<i style="width:${v/tot*100}%;background:${BUCK[i][1]}" title="${BUCK[i][0]}"></i>`:"").join("")}</div>
      <div class="legend">${BUCK.map(([l,c])=>`<span><i style="background:${c}"></i>${l}</span>`).join("")}</div>`:""}
      <div class="toolbar"><input type="search" id="f-q" placeholder="Buscar cliente o NIT…" value="${esc(S.f.q)}"></div>
    </div>
    ${!g.length?`<div class="empty"><b>Sin cartera pendiente</b>Las ventas a crédito con saldo aparecen aquí automáticamente.</div>`:`
    <div class="tablewrap"><table><thead><tr><th>Cliente</th>${BUCK.map(([l])=>`<th class="r">${l}</th>`).join("")}<th class="r">Saldo</th><th class="r">Mora máx.</th></tr></thead><tbody>
    ${lista.map(x=>{ const cli=S.clientes.find(c=>c.id===x.clienteId); const abierto=S.carteraAbierta===x.key;
      return `<tr class="click" data-cli="${esc(x.key)}"><td><b>${esc(x.nombre)}</b><div class="hint">${esc(x.nit?"NIT "+x.nit:"")}${cli?.contacto?" · "+esc(cli.contacto):""}${cli?.telefono?" · "+esc(cli.telefono):""}</div></td>
        ${x.b.map(v=>`<td class="r num">${v?fmt$(v):"—"}</td>`).join("")}<td class="r num"><b>${fmt$(x.total)}</b></td>
        <td class="r">${x.mora>0?`<span class="pill ${x.mora>30?"p-danger":"p-warn"}">${x.mora} d</span>`:`<span class="pill p-ok">Al día</span>`}</td></tr>
        ${abierto?`<tr><td colspan="8" style="background:var(--surface-2)">${detalleCartera(x,cli)}</td></tr>`:""}`; }).join("")}
    </tbody></table></div>`}
  </section>`;
}
function detalleCartera(x, cli){
  return `<div class="stack" style="padding:6px 2px">
    ${cli?`<div class="contact"><b>Contacto: ${esc(cli.contacto||"—")}</b><span>${esc([cli.telefono,cli.email,cli.direccion,cli.ciudad].filter(Boolean).join(" · "))}</span>
      ${cli.cupo?`<span>Cupo ${fmt$(cli.cupo)} · usado ${Math.round(x.total/n0(cli.cupo)*100)}%</span>`:""}</div>`:""}
    <div class="tablewrap"><table><thead><tr><th>Venta</th><th>Factura</th><th>Fecha</th><th>Vence</th><th class="r">Total</th><th class="r">Abonado</th><th class="r">Saldo</th><th></th></tr></thead><tbody>
    ${x.ventas.sort((a,b)=>String(a.vence).localeCompare(b.vence)).map(v=>{ const dd=dias(v.vence||v.fecha,hoy());
      return `<tr><td><span class="tag">${esc(v.numero)}</span></td><td>${esc(v.factura||"—")}</td><td>${fecha(v.fecha)}</td>
      <td>${fecha(v.vence)} ${dd>0?`<span class="hint up">(${dd} d)</span>`:""}</td><td class="r num">${fmt$(totales(v).total)}</td><td class="r num">${fmt$(pagado(v))}</td>
      <td class="r num"><b>${fmt$(saldo(v))}</b></td><td><button class="btn btn-sm" data-abonar="${esc(v.id)}">Abonar</button></td></tr>
      ${S.abono===v.id?`<tr><td colspan="8">${formAbono("ca")}</td></tr>`:""}`; }).join("")}
    </tbody></table></div></div>`;
}
CABLES.cartera = () => {
  const q=$("#f-q"); if(q) q.oninput = () => { S.f.q=q.value; pintar(); };
  $$("[data-cli]").forEach(tr => tr.onclick = () => { S.carteraAbierta = S.carteraAbierta===tr.dataset.cli?null:tr.dataset.cli; S.abono=null; pintar(); });
  $$("[data-abonar]").forEach(b => b.onclick = e => { e.stopPropagation(); S.abono = S.abono===b.dataset.abonar?null:b.dataset.abonar; pintar(); });
  const add=$("#ca-add"); if(add) add.onclick = async () => {
    const a=leerAbono("ca"); if(!a) return; const v=S.ventas.find(x=>x.id===S.abono); if(!v) return;
    if(a.valor>saldo(v)+0.5){ toast(`El abono supera el saldo de ${fmt$(saldo(v))}.`); return; }
    try{ await guardar("ventas", v.id, limpiar({...v, abonos:[...(v.abonos||[]),a]})); S.abono=null; toast("Abono registrado."); }catch(e){ toast(errMsg(e)); }
  };
  $("#csv").onclick = () => {
    const rows=[["Cliente","NIT","Venta","Factura","Fecha","Vence","Dias mora","Total","Abonado","Saldo"]];
    S.ventas.filter(v=>saldo(v)>0.5).forEach(v=>rows.push([v.cliente?.nombre,v.cliente?.nit,v.numero,v.factura,v.fecha,v.vence,Math.max(0,dias(v.vence||v.fecha,hoy())),Math.round(totales(v).total),Math.round(pagado(v)),Math.round(saldo(v))]));
    const csv="﻿"+rows.map(r=>r.map(c=>`"${String(c??"").replace(/"/g,'""')}"`).join(";")).join("\r\n");
    descargar(`Cartera_Montlac_${hoy()}.csv`, csv);
  };
};

