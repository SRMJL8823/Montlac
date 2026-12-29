/* --------------------------------------------------------------- PRECIOS */
const MARCAS = ["GMI","Montlac","GOMOCOL"];
const marcaDe = p => p?.marca || "GMI";
function marcaDeCat(cat){ return marcaDe(S.productos.find(p=>p.categoria===cat)); }
function lineaDe(cat){ return S.productos.find(p=>p.categoria===cat && p.linea)?.linea || ""; }
function vistaPrecios(){
  const q=norm(S.f.q), mf=S.f.marca||"";
  let ps=productosOrdenados();
  if(mf) ps=ps.filter(p=>marcaDe(p)===mf);
  const catsVis=[...new Set(ps.map(p=>p.categoria))];
  if(S.f.cat) ps=ps.filter(p=>p.categoria===S.f.cat);
  if(q) ps=ps.filter(p=>norm(p.categoria+" "+p.presentacion+" "+(p.linea||"")+" "+marcaDe(p)).includes(q));
  const cats=[...new Set(ps.map(p=>p.categoria))];
  const dirty=Object.keys(S.precioDirty).length;
  const n = m => S.productos.filter(p=>!m||marcaDe(p)===m).length;
  const alcance = S.f.cat ? S.f.cat : mf ? "productos "+mf : "todo";
  return `
  <div class="pagehead"><div><h1>Lista de precios</h1><p>Productos GMI, pinturas Montlac y línea GOMOCOL. Edita costo, margen, precio de contado o precio a crédito; al guardar, el precio vigente pasa a «Precio anterior» y queda en el historial.</p></div>
    <div class="spacer row"><button class="btn" id="pdf-lista">Lista en PDF</button><button class="btn" id="nuevo-prod">Agregar producto</button>
    <button class="btn btn-primary" id="guardar-precios" ${dirty?"":"disabled"}>Guardar cambios${dirty?` (${dirty})`:""}</button></div></div>
  <div class="row" style="margin-bottom:14px;gap:6px" role="tablist" aria-label="Marca">
    ${[["","Todas"],...MARCAS.map(m=>[m,m])].map(([v,l])=>`<button class="btn btn-sm ${mf===v?"btn-primary":""}" data-marca="${v}" aria-pressed="${mf===v}">${l} <span class="hint" style="color:inherit;opacity:.75">${n(v)}</span></button>`).join("")}
  </div>
  ${(!mf||mf==="GMI")?`<section class="card" style="margin-bottom:14px"><div class="card-b stack">
    <div class="endoso"><img class="gmi" src="${GMI_WHITE}" alt="GMI — We Build Trust"><div class="sello"><small>Una marca de</small><img src="${MTL_H_COLOR}" alt="Montlac"></div>
      <p class="hint spacer" style="margin:0;max-width:52ch">Montlac respalda, GMI vende. Cada línea GMI se asocia a una familia con su color propio. Precios antes de IVA. ${esc(S.config.notaEpoxicos)}</p></div>
    <div class="famgrid">${FAMILIAS.map(f=>{ const nn=categorias().filter(c=>marcaDeCat(c)==="GMI"&&familiaDe(c)?.id===f.id);
      return `<div class="famcard" style="background:linear-gradient(135deg,${f.c1},${f.c2});color:${f.tx||"#25253D"}"><b>${f.nombre}<span>${f.sub}</span></b><small>${esc(f.desc)}${nn.length?` · ${nn.map(esc).join(", ")}`:" · sin líneas asignadas"}</small></div>`; }).join("")}</div>
  </div></section>`:""}
  <section class="card">
    <div class="card-b" style="padding-bottom:0"><div class="toolbar">
      <input type="search" id="f-q" placeholder="Buscar producto…" value="${esc(S.f.q)}">
      <select id="f-cat"><option value="">Todas las líneas</option>${catsVis.map(c=>`<option ${S.f.cat===c?"selected":""}>${esc(c)}</option>`).join("")}</select>
      <span class="spacer row"><label class="f" style="flex-direction:row;align-items:center;gap:6px">Ajuste masivo
        <input type="number" id="ajuste" step="0.5" placeholder="%" style="width:80px"></label>
        <button class="btn btn-sm" id="aplicar-ajuste">Aplicar a ${esc(alcance)}</button></span>
    </div></div>
    ${S.ent?.tipo==="prod"?formProducto():""}
    ${!S.productos.length?`<div class="empty"><b>No hay productos en la lista</b>Agrega el primero con «Agregar producto».</div>`:!ps.length?`<div class="empty">Ningún producto coincide con la búsqueda.</div>`:`
    <div class="tablewrap"><table class="items"><thead><tr><th>Presentación</th><th class="r">Empaque</th><th class="r">Rend. m²</th><th class="r">Costo</th><th class="r">Margen %</th>
      <th class="r">Precio contado</th><th class="r">Precio crédito</th><th class="r">Anterior</th><th class="r">Var.</th><th class="r">Lista original</th><th></th></tr></thead><tbody>
    ${cats.map(c=>{ const mc=marcaDeCat(c), ln=lineaDe(c);
      return `<tr><td class="cat" colspan="11"><div class="row" style="gap:12px">${esc(c)} <span class="pill p-info">${esc(mc)}</span>${mc==="GMI"?famChip(c):""}
        ${ln?`<span class="hint" style="text-transform:none;letter-spacing:0;font-family:var(--f-body);font-weight:400">${esc(ln)}</span>`:""}
        ${mc==="GMI"?`<select class="spacer" data-famcat="${esc(c)}" aria-label="Familia GMI de ${esc(c)}" style="width:auto;padding:3px 8px;font-size:11.5px;text-transform:none;letter-spacing:0;font-weight:500">
          <option value="">Sin familia</option>${FAMILIAS.map(f=>`<option value="${f.id}" ${familiaDe(c)?.id===f.id?"selected":""}>${f.nombre} ${f.sub}</option>`).join("")}</select>`:""}</div></td></tr>
      ${ps.filter(p=>p.categoria===c).map(p=>{ const dv=S.precioDirty[p.id]||{}; const costo=dv.costo??p.costo, precio=dv.precio??p.precio, cred=dv.credito!==undefined?dv.credito:p.precioCredito;
        const conCosto = n0(costo)>0; const mg = conCosto && n0(precio)?(1-n0(costo)/n0(precio))*100:null; const ant=n0(p.precioAnterior); const vr = ant?((n0(p.precio)-ant)/ant*100):null;
        return `<tr>
        <td>${esc(p.presentacion)}${p.activo===false?` <span class="pill p-mute">Inactivo</span>`:""}
          ${(p.historial||[]).length?`<details class="hist"><summary>Historial (${p.historial.length})</summary>${p.historial.slice().reverse().map(h=>
            `<div class="hint">${fecha(h.fecha)} · ${fmt$(h.precio)}${h.credito?` · crédito ${fmt$(h.credito)}`:""}${n0(h.costo)?` (costo ${fmt$(h.costo)})`:""}${h.nota?` · ${esc(h.nota)}`:""}</div>`).join("")}</details>`:""}</td>
        <td class="r num hint">${n0(p.unidadesEmpaque)>1?`x ${fmtN(p.unidadesEmpaque)} und`:n0(p.unidadesEmpaque)===1?"1 und":"—"}</td>
        <td class="r num">${esc(p.rendimiento||"—")}</td>
        <td class="r"><input class="w-prc" type="number" min="0" id="pc-${esc(p.id)}" data-pid="${esc(p.id)}" data-pk="costo" value="${conCosto?Math.round(n0(costo)):""}" placeholder="Sin costo"></td>
        <td class="r">${conCosto?`<input class="w-pct" type="number" step="0.1" max="99" id="pm-${esc(p.id)}" data-pid="${esc(p.id)}" data-pk="margen" value="${mg==null?"":mg.toFixed(1)}">`:`<span class="hint">—</span>`}</td>
        <td class="r"><input class="w-prc" type="number" min="0" id="pp-${esc(p.id)}" data-pid="${esc(p.id)}" data-pk="precio" value="${Math.round(n0(precio))}" ${dv.precio!=null?'style="border-color:var(--danger)"':""}></td>
        <td class="r"><input class="w-prc" type="number" min="0" id="pk-${esc(p.id)}" data-pid="${esc(p.id)}" data-pk="credito" value="${n0(cred)?Math.round(n0(cred)):""}" placeholder="= contado" ${dv.credito!==undefined?'style="border-color:var(--danger)"':""}></td>
        <td class="r num">${ant?fmt$(ant):"—"}</td>
        <td class="r num ${vr>0?"up":vr<0?"down":""}">${vr==null?"—":(vr>0?"+":"")+vr.toFixed(1)+"%"}</td>
        <td class="r num hint">${p.precioLista!=null?fmt$(p.precioLista):"—"}</td>
        <td><button class="btn btn-sm" data-editp="${esc(p.id)}">Editar</button></td></tr>`; }).join("")}`; }).join("")}
    </tbody></table></div>`}
  </section>`;
}
function formProducto(){
  const p=S.ent.data;
  return `<div class="card-b" style="border-top:1px solid var(--line-soft)"><div class="stack">
    <h3>${S.ent.nuevo?"Nuevo producto":"Editar "+esc(p.categoria)+" · "+esc(p.presentacion)}</h3>
    <div class="g4">
      <label class="f"><span>Marca</span><select id="np-marca">${MARCAS.map(m=>`<option ${marcaDe(p)===m?"selected":""}>${m}</option>`).join("")}</select></label>
      <label class="f"><span>Línea / producto</span><input type="text" id="np-cat" list="cats" value="${esc(p.categoria)}"><datalist id="cats">${categorias().map(c=>`<option value="${esc(c)}">`).join("")}</datalist></label>
      <label class="f span2"><span>Descripción de la línea</span><input type="text" id="np-linea" value="${esc(p.linea||"")}" placeholder="Ej. Pintura impermeabilizante acrílica"></label>
      <label class="f"><span>Presentación</span><input type="text" id="np-pres" value="${esc(p.presentacion)}" placeholder="Galón, Cuñete…"></label>
      <label class="f"><span>Unidades por empaque</span><input type="number" min="0" id="np-emp" value="${esc(p.unidadesEmpaque??"")}"></label>
      <label class="f"><span>Rendimiento m²</span><input type="text" id="np-rend" value="${esc(p.rendimiento)}"></label>
      <label class="f"><span>Orden en la lista</span><input type="number" id="np-ord" value="${esc(p.orden)}"></label>
      <label class="f"><span>Costo unitario</span><input type="number" id="np-costo" value="${n0(p.costo)?esc(p.costo):""}" placeholder="Sin costo"></label>
      <label class="f"><span>Precio de contado</span><input type="number" id="np-precio" value="${esc(p.precio)}"></label>
      <label class="f"><span>Precio a crédito</span><input type="number" id="np-cred" value="${n0(p.precioCredito)?esc(p.precioCredito):""}" placeholder="Igual al de contado"></label>
      <label class="f"><span>Estado</span><select id="np-act"><option value="1" ${p.activo!==false?"selected":""}>Activo</option><option value="0" ${p.activo===false?"selected":""}>Inactivo</option></select></label>
    </div>
    ${S.confirmar==="prod"?`<div class="confirm">¿Eliminar este producto de la lista? <button class="btn btn-sm btn-danger" id="np-si">Eliminar</button><button class="btn btn-sm" id="np-no">Cancelar</button></div>`:""}
    <div class="row"><button class="btn btn-primary" id="np-guardar">Guardar producto</button><button class="btn" id="np-cancel">Cancelar</button>
      ${!S.ent.nuevo?`<button class="btn btn-danger spacer" id="np-borrar">Eliminar</button>`:""}</div></div></div>`;
}
function conHistorial(p, nuevoPrecio, nuevoCosto, nota, nuevoCredito){
  const o = {...p}; delete o.id;
  const credAnt = n0(p.precioCredito), credNuevo = nuevoCredito===undefined ? credAnt : n0(nuevoCredito);
  const cambiaPrecio = Math.round(n0(nuevoPrecio))!==Math.round(n0(p.precio));
  const cambiaCosto  = Math.round(n0(nuevoCosto))!==Math.round(n0(p.costo));
  const cambiaCred   = Math.round(credNuevo)!==Math.round(credAnt);
  if(cambiaPrecio || cambiaCosto || cambiaCred){
    if(cambiaPrecio) o.precioAnterior = n0(p.precio);
    if(cambiaCred) o.creditoAnterior = credAnt || null;
    o.costoAnterior = n0(p.costo);
    o.historial = [...(p.historial||[]), { fecha:hoy(), precio:n0(p.precio), costo:n0(p.costo), ...(credAnt?{ credito:credAnt }:{}), nota:nota||"Precio reemplazado" }].slice(-30);
    o.precio = Math.round(n0(nuevoPrecio)); o.costo = Math.round(n0(nuevoCosto)); o.precioCredito = credNuevo ? Math.round(credNuevo) : null;
    o.actualizado = new Date().toISOString();
  }
  return o;
}
CABLES.precios = () => {
  $$("[data-famcat]").forEach(sel => sel.onchange = async () => {
    const fam = { ...(S.config.familias||{}) }; fam[sel.dataset.famcat] = sel.value;
    try{ await S.db.doc("config/general").set({ ...S.config, familias:fam }); toast("Familia actualizada."); }catch(e){ toast(errMsg(e)); }
  });
  $$("[data-marca]").forEach(b => b.onclick = () => { S.f.marca=b.dataset.marca; S.f.cat=""; pintar(); });
  const q=$("#f-q"); if(q) q.oninput = () => { S.f.q=q.value; pintar(); };
  const fc=$("#f-cat"); fc.onchange = () => { S.f.cat=fc.value; pintar(); };
  $$("[data-pk]").forEach(el => el.onchange = () => {
    const p=S.productos.find(x=>x.id===el.dataset.pid); const dv=S.precioDirty[p.id] || {};
    const costo = n0(dv.costo ?? p.costo);
    if(el.dataset.pk==="costo"){ const mg=margen({costo:dv.costo??p.costo, precio:dv.precio??p.precio}); dv.costo=n0(el.value);
      if(n0(p.costo)>0 && mg>0 && mg<99) dv.precio=Math.round(n0(el.value)/(1-mg/100)); }
    if(el.dataset.pk==="margen"){ const m=Math.min(99,n0(el.value)); if(costo>0) dv.precio=Math.round(costo/(1-m/100)); }
    if(el.dataset.pk==="precio"){ dv.precio=n0(el.value); }
    if(el.dataset.pk==="credito"){ dv.credito = el.value==="" ? 0 : n0(el.value); }
    const igual = Math.round(n0(dv.precio??p.precio))===Math.round(n0(p.precio)) && Math.round(n0(dv.costo??p.costo))===Math.round(n0(p.costo))
      && (dv.credito===undefined || Math.round(n0(dv.credito))===Math.round(n0(p.precioCredito)));
    if(igual) delete S.precioDirty[p.id]; else S.precioDirty[p.id]=dv;
    pintar();
  });
  $("#guardar-precios").onclick = async () => {
    const ids=Object.keys(S.precioDirty); let ok=0;
    for(const id of ids){ const p=S.productos.find(x=>x.id===id); const dv=S.precioDirty[id];
      try{ await guardar("productos", id, conHistorial(p, dv.precio??p.precio, dv.costo??p.costo, undefined, dv.credito)); delete S.precioDirty[id]; ok++; }catch(e){ toast(errMsg(e)); break; } }
    if(ok) toast(`${ok} producto(s) actualizado(s).`); pintar();
  };
  $("#aplicar-ajuste").onclick = async () => {
    const pct=n0($("#ajuste").value); if(!pct){ toast("Escribe el porcentaje de ajuste, por ejemplo 5 o -3."); return; }
    const ps=S.productos.filter(p=>(!S.f.marca||marcaDe(p)===S.f.marca) && (!S.f.cat||p.categoria===S.f.cat)); let ok=0;
    for(const p of ps){ try{ await guardar("productos", p.id, conHistorial(p, Math.round(n0(p.precio)*(1+pct/100)), p.costo, `Ajuste ${pct>0?"+":""}${pct}%`,
      n0(p.precioCredito)?Math.round(n0(p.precioCredito)*(1+pct/100)):undefined)); ok++; }catch(e){ toast(errMsg(e)); break; } }
    toast(`Ajuste de ${pct}% aplicado a ${ok} producto(s).`);
  };
  $("#nuevo-prod").onclick = () => { S.ent={ tipo:"prod", nuevo:true, data:{ marca:S.f.marca||"GMI", categoria:S.f.cat||"", presentacion:"", rendimiento:"", costo:0, precio:0, orden:(S.productos.reduce((m,p)=>Math.max(m,n0(p.orden)),0)+10), activo:true } }; S.confirmar=null; pintar(); };
  $$("[data-editp]").forEach(b => b.onclick = () => { const p=S.productos.find(x=>x.id===b.dataset.editp); S.ent={ tipo:"prod", nuevo:false, data:clone(p) }; S.confirmar=null; pintar(); window.scrollTo(0,0); });
  $("#pdf-lista").onclick = () => pdfLista();
  if(S.ent?.tipo==="prod"){
    $("#np-cancel").onclick = () => { S.ent=null; S.confirmar=null; pintar(); };
    $("#np-guardar").onclick = async () => {
      const p=S.ent.data; const v = { marca:$("#np-marca").value, categoria:$("#np-cat").value.trim().toUpperCase(), linea:$("#np-linea").value.trim(), presentacion:$("#np-pres").value.trim(),
        rendimiento:$("#np-rend").value.trim(), unidadesEmpaque:n0($("#np-emp").value)||null, orden:n0($("#np-ord").value), activo:$("#np-act").value==="1" };
      if(!v.categoria||!v.presentacion){ toast("Escribe la línea y la presentación."); return; }
      const costo=n0($("#np-costo").value), precio=n0($("#np-precio").value), cred=n0($("#np-cred").value);
      try{
        if(S.ent.nuevo){ const id=norm(v.marca+"-"+v.categoria+"-"+v.presentacion).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+Date.now().toString(36).slice(-4);
          await guardar("productos", id, { ...v, costo, precio, precioCredito:cred||null, precioAnterior:null, precioLista:precio, creditoLista:cred||null, historial:[], creado:new Date().toISOString() }); }
        else { await guardar("productos", p.id, { ...conHistorial(p, precio, costo, undefined, cred), ...v }); }
        S.ent=null; toast("Producto guardado."); pintar();
      }catch(e){ toast(errMsg(e)); }
    };
    const nb=$("#np-borrar"); if(nb) nb.onclick = () => { S.confirmar="prod"; pintar(); };
    const si=$("#np-si"); if(si) si.onclick = async () => { try{ await borrar("productos", S.ent.data.id); S.ent=null; S.confirmar=null; toast("Producto eliminado."); pintar(); }catch(e){ toast(errMsg(e)); } };
    const no=$("#np-no"); if(no) no.onclick = () => { S.confirmar=null; pintar(); };
  }
};

