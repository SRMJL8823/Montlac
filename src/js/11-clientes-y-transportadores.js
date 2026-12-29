/* --------------------------------------------------------------- CLIENTES Y TRANSPORTADORES */
const ENT = {
  clientes:{ col:"clientes", tab:"clientes", titulo:"Cliente", plural:"Clientes", pref:"cli",
    intro:"Directorio de clientes con contacto, condiciones de crédito y cupo.",
    campos:[["nombre","Razón social","text",2],["nit","NIT / CC"],["ciudad","Ciudad"],["contacto","Persona de contacto"],["cargo","Cargo"],
            ["telefono","Teléfono","tel"],["email","Correo","email"],["direccion","Dirección","text",2],["plazo","Plazo de crédito (días, máx. 45)","number"],["cupo","Cupo de crédito","number"],["notas","Notas","text",2]] },
  transp:{ col:"transportadores", tab:"transp", titulo:"Transportador", plural:"Transportadores", pref:"tr",
    intro:"Empresas de transporte y conductores para remisiones y órdenes de compra.",
    campos:[["empresa","Empresa transportadora","text",2],["nit","NIT"],["ciudad","Ciudad / ruta"],["conductor","Conductor"],["cedula","Cédula del conductor"],
            ["telefono","Teléfono","tel"],["email","Correo","email"],["placa","Placa"],["vehiculo","Tipo de vehículo"],["notas","Notas","text",2]] },
};
function vistaEntidad(key){
  const E=ENT[key], q=norm(S.f.q);
  let xs=[...S[E.col]].sort((a,b)=>String(a.nombre||a.empresa).localeCompare(b.nombre||b.empresa));
  if(q) xs=xs.filter(x=>norm(Object.values(x).join(" ")).includes(q));
  return `
  <div class="pagehead"><div><h1>${E.plural}</h1><p>${E.intro}</p></div><button class="btn btn-primary spacer" id="ent-nuevo">Nuevo ${E.titulo.toLowerCase()}</button></div>
  ${S.ent&&S.ent.tipo===key?formEntidad(key):""}
  <section class="card">
    <div class="card-b" style="padding-bottom:0"><div class="toolbar"><input type="search" id="f-q" placeholder="Buscar…" value="${esc(S.f.q)}"><span class="hint spacer">${xs.length} registro(s)</span></div></div>
    ${!S[E.col].length?`<div class="empty"><b>Aún no hay ${E.plural.toLowerCase()}</b>Registra el primero con «Nuevo ${E.titulo.toLowerCase()}».</div>`:`
    <div class="tablewrap"><table><thead><tr>${key==="clientes"
      ?`<th>Cliente</th><th>Contacto</th><th>Teléfono / correo</th><th>Ciudad</th><th class="r">Plazo</th><th class="r">Saldo cartera</th><th>RUT</th><th>Crédito</th>`
      :`<th>Empresa</th><th>Conductor</th><th>Placa</th><th>Teléfono</th><th>Ciudad / ruta</th><th class="r">Remisiones</th>`}</tr></thead><tbody>
    ${xs.map(x=> key==="clientes"
      ? `<tr class="click" data-ent="${esc(x.id)}"><td><b>${esc(x.nombre)}</b><div class="hint">${esc(x.nit?"NIT "+x.nit:"")}</div></td><td>${esc(x.contacto||"—")}<div class="hint">${esc(x.cargo||"")}</div></td>
         <td>${esc(x.telefono||"—")}<div class="hint">${esc(x.email||"")}</div></td><td>${esc(x.ciudad||"—")}</td><td class="r num">${x.plazo?esc(x.plazo)+" d":"—"}</td>
         <td class="r num">${fmt$(S.ventas.filter(v=>v.clienteId===x.id).reduce((s,v)=>s+saldo(v),0))}</td>
         <td>${rutDe(x.id)?`<span class="pill p-ok"><i></i>Adjunto</span>`:`<span class="pill p-mute">Falta</span>`}</td><td>${pillCred(estudioDe(x.id)?.decision?.estado)}</td></tr>`
      : `<tr class="click" data-ent="${esc(x.id)}"><td><b>${esc(x.empresa||"—")}</b><div class="hint">${esc(x.nit?"NIT "+x.nit:"")}</div></td><td>${esc(x.conductor||"—")}<div class="hint">${esc(x.cedula?"CC "+x.cedula:"")}</div></td>
         <td>${x.placa?`<span class="tag">${esc(x.placa)}</span>`:"—"}<div class="hint">${esc(x.vehiculo||"")}</div></td><td>${esc(x.telefono||"—")}</td><td>${esc(x.ciudad||"—")}</td>
         <td class="r num">${S.remisiones.filter(r=>r.transportadorId===x.id).length}</td></tr>`).join("")}
    </tbody></table></div>`}
  </section>`;
}
function formEntidad(key){
  const E=ENT[key], x=S.ent.data;
  return `<section class="card" style="margin-bottom:14px"><div class="card-h"><h2>${S.ent.nuevo?"Nuevo "+E.titulo.toLowerCase():esc(x.nombre||x.empresa)}</h2></div><div class="card-b stack">
    ${key==="clientes"?bloqueRUT(x):""}
    <div class="g4">${E.campos.map(([k,l,t="text",span])=>`<label class="f ${span?"span2":""}"><span>${l}</span><input type="${t}" id="e-${k}" data-e="${k}" value="${esc(x[k]??"")}"></label>`).join("")}</div>
    ${key==="clientes"&&!S.ent.nuevo?seccionDocsCliente(x):""}
    ${key==="clientes"?seccionPreciosCliente(x):""}
    ${S.confirmar==="ent"?`<div class="confirm">¿Eliminar este registro? Los documentos ya creados conservan sus datos. <button class="btn btn-sm btn-danger" id="e-si">Eliminar</button><button class="btn btn-sm" id="e-no">Cancelar</button></div>`:""}
    <div class="row"><button class="btn btn-primary" id="e-guardar">Guardar</button><button class="btn" id="e-cancel">Cancelar</button>
      ${!S.ent.nuevo&&key==="clientes"?`<button class="btn btn-lime" data-go-cred="${esc(x.id)}">Estudio de crédito</button>`:""}
      ${!S.ent.nuevo?`<button class="btn btn-danger spacer" id="e-borrar">Eliminar</button>`:""}</div></div></section>`;
}
function cablearEntidad(key){
  const E=ENT[key];
  const q=$("#f-q"); if(q) q.oninput = () => { S.f.q=q.value; pintar(); };
  $("#ent-nuevo").onclick = () => { S.ent={ tipo:key, nuevo:true, data:{} }; S.confirmar=null; S.rutFile=null; pintar(); };
  $$("[data-ent]").forEach(tr => tr.onclick = () => { S.ent={ tipo:key, nuevo:false, data:clone(S[E.col].find(x=>x.id===tr.dataset.ent)) }; S.confirmar=null; pintar(); window.scrollTo(0,0); });
  if(!S.ent || S.ent.tipo!==key) return;
  $$("[data-e]").forEach(el => el.oninput = () => { S.ent.data[el.dataset.e] = el.type==="number" ? n0(el.value) : el.value; });
  $("#e-cancel").onclick = () => { S.ent=null; S.confirmar=null; S.rutFile=null; pintar(); };
  $("#e-guardar").onclick = async () => {
    const x=S.ent.data; const nombre = key==="clientes" ? x.nombre : (x.empresa||x.conductor);
    if(!String(nombre||"").trim()){ toast(key==="clientes"?"Escribe la razón social.":"Escribe la empresa o el conductor."); return; }
    const id = x.id || uid(E.pref); const o={...x}; delete o.id; if(S.ent.nuevo) o.creado=new Date().toISOString();
    if(key==="clientes" && o.plazo!=null){ if(n0(o.plazo)>PLAZO_MAX) toast(`Plazo ajustado al máximo de ${PLAZO_MAX} días.`); o.plazo=clampPlazo(o.plazo); }
    try{ await guardar(E.col, id, o); }catch(e){ toast(errMsg(e)); return; }
    if(key==="clientes" && S.rutFile && S.assets){
      try{ await adjuntarRUT(id, o, S.rutFile); toast(`${E.titulo} guardado con su RUT.`); }catch(e){ toast(`${E.titulo} guardado, pero el RUT no se pudo adjuntar: ${msgSubida(e)}`); }
    } else toast(`${E.titulo} guardado.`);
    S.ent=null; S.rutFile=null; pintar();
  };
  const b=$("#e-borrar"); if(b) b.onclick = () => { S.confirmar="ent"; pintar(); };
  const si=$("#e-si"); if(si) si.onclick = async () => { try{ await borrar(E.col, S.ent.data.id); S.ent=null; S.confirmar=null; toast("Registro eliminado."); pintar(); }catch(e){ toast(errMsg(e)); } };
  const no=$("#e-no"); if(no) no.onclick = () => { S.confirmar=null; pintar(); };
  $$("[data-go-cred]").forEach(b => b.onclick = () => { S.ent=null; abrirEstudio(b.dataset.goCred); });
  cablearPreciosCliente(); cablearDocsCliente(); cablearRUT();
}
const vistaClientes = () => vistaEntidad("clientes"); CABLES.clientes = () => cablearEntidad("clientes");
const vistaTransp   = () => vistaEntidad("transp");   CABLES.transp   = () => cablearEntidad("transp");

