
/* ---------------------------------------------------------------
   RESPALDOS · descargar y restaurar copias de seguridad
   Archivo JSON: { formato:"plataforma-montlac-respaldo", version:1, creado, empresa,
                   colecciones:{ clientes:[{id, data}], cotizaciones:[…], … } }
   Restaurar nunca borra: agrega lo que falta y, si se elige, reemplaza lo distinto.
   --------------------------------------------------------------- */
const RESP_FORMATO = "plataforma-montlac-respaldo";
const RESP_COLS = [
  ["clientes","Clientes"],["cotizaciones","Cotizaciones"],["ventas","Ventas"],["remisiones","Remisiones"],
  ["ordenes","Órdenes de compra"],["estudios","Estudios de crédito"],["prospectos","Atención (prospectos)"],
  ["transportadores","Transportadores"],["productos","Lista de precios"],
];
const RESP_DEF = ["clientes","cotizaciones"];
function respEstado(){ return S.resp || (S.resp = { sel:new Set(RESP_DEF), archivo:null, plan:null, modo:"faltantes", confirmar:false, busy:false, msg:null }); }
const sinId = d => { const o = { ...d }; delete o.id; return o; };
const mismo = (a,b) => JSON.stringify(ordenar(a)) === JSON.stringify(ordenar(b));
function ordenar(v){ if(Array.isArray(v)) return v.map(ordenar); if(v && typeof v==="object") return Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordenar(v[k])])); return v; }

function seccionRespaldos(){
  const R=respEstado(), P=R.plan;
  return `<section class="card" style="margin-top:16px"><div class="card-h"><h2>Copias de seguridad</h2><span class="hint spacer">Archivo JSON que esta plataforma puede volver a leer</span></div>
    <div class="card-b stack">
      <p style="margin:0">Descarga una copia de los datos para guardarla en tu computador o en Drive. Si algo se borra o se daña, la subes aquí y la plataforma recupera lo que falta.</p>
      <div class="row" style="gap:14px">${RESP_COLS.map(([k,l])=>`<label class="row" style="gap:6px;font-size:13px"><input type="checkbox" data-rsel="${k}" ${R.sel.has(k)?"checked":""}> ${l} <span class="hint">${(S[k]||[]).length}</span></label>`).join("")}</div>
      <div class="row"><button class="btn btn-primary" id="rs-desc" ${R.sel.size?"":"disabled"}>Descargar copia</button>
        <span class="hint">${[...R.sel].map(k=>`${(S[k]||[]).length} ${RESP_COLS.find(c=>c[0]===k)[1].toLowerCase()}`).join(" · ")}</span></div>
      <hr style="border:0;border-top:1px solid var(--line-soft);margin:4px 0">
      <div class="row"><label class="btn" style="cursor:pointer">Elegir archivo de respaldo<input type="file" id="rs-file" accept="application/json,.json" hidden></label>
        ${R.archivo?`<span class="tag">${esc(R.archivo.nombre)}</span><span class="hint">creado ${fechaHora(R.archivo.creado)}</span>`:`<span class="hint">Un archivo .json descargado de esta plataforma.</span>`}</div>
      ${R.msg?`<div class="notice ${R.msg[0]}">${esc(R.msg[1])}</div>`:""}
      ${P?`<div class="tablewrap"><table><thead><tr><th>Datos</th><th class="r">En el archivo</th><th class="r">Faltan en la plataforma</th><th class="r">Distintos</th><th class="r">Iguales</th></tr></thead><tbody>
        ${P.map(c=>`<tr><td>${esc(c.titulo)}</td><td class="r num">${c.total}</td><td class="r num"><b>${c.nuevos.length}</b></td><td class="r num">${c.distintos.length}</td><td class="r num hint">${c.iguales}</td></tr>`).join("")}</tbody></table></div>
        <div class="stack" style="gap:6px">
          <label class="row" style="gap:8px;font-size:13px"><input type="radio" name="rs-modo" value="faltantes" ${R.modo==="faltantes"?"checked":""}> Solo recuperar lo que falta (no cambia nada de lo que ya existe)</label>
          <label class="row" style="gap:8px;font-size:13px"><input type="radio" name="rs-modo" value="todo" ${R.modo==="todo"?"checked":""}> Recuperar lo que falta y volver a la versión del archivo en los distintos</label></div>
        ${R.confirmar?`<div class="confirm">Se van a escribir ${respAEscribir().length} documento(s) en la plataforma. Nada se borra. <button class="btn btn-sm btn-danger" id="rs-si" ${R.busy?"disabled":""}>${R.busy?"Restaurando…":"Restaurar"}</button><button class="btn btn-sm" id="rs-no">Cancelar</button></div>`
          :`<div class="row"><button class="btn btn-lime" id="rs-rest" ${respAEscribir().length?"":"disabled"}>Restaurar ${respAEscribir().length} documento(s)</button><button class="btn" id="rs-limpiar">Quitar archivo</button></div>`}`:""}
    </div></section>`;
}
function respAEscribir(){
  const R=respEstado(); if(!R.plan) return [];
  return R.plan.flatMap(c => [...c.nuevos, ...(R.modo==="todo" ? c.distintos : [])].map(x => ({ col:c.col, id:x.id, data:x.data })));
}
function respPlan(json){
  if(!json || json.formato!==RESP_FORMATO || typeof json.colecciones!=="object") throw new Error("formato");
  return RESP_COLS.filter(([k])=>Array.isArray(json.colecciones[k])).map(([k,titulo])=>{
    const actual = new Map((S[k]||[]).map(d=>[d.id, sinId(d)]));
    const nuevos=[], distintos=[]; let iguales=0;
    for(const x of json.colecciones[k]){
      if(!x || typeof x.id!=="string" || !/^[\w.~:@+-]{1,200}$/.test(x.id) || !x.data || typeof x.data!=="object") continue;
      const data = sinId(x.data), hay = actual.get(x.id);
      if(!hay) nuevos.push({ id:x.id, data }); else if(mismo(hay, data)) iguales++; else distintos.push({ id:x.id, data });
    }
    return { col:k, titulo, total:json.colecciones[k].length, nuevos, distintos, iguales };
  });
}
function cablearRespaldos(){
  const R=respEstado();
  $$("[data-rsel]").forEach(el => el.onchange = () => { el.checked ? R.sel.add(el.dataset.rsel) : R.sel.delete(el.dataset.rsel); pintar(); });
  const d=$("#rs-desc"); if(d) d.onclick = async () => {
    const colecciones = Object.fromEntries([...R.sel].map(k=>[k,(S[k]||[]).map(x=>({ id:x.id, data:sinId(x) }))]));
    const json = { formato:RESP_FORMATO, version:1, creado:new Date().toISOString(), empresa:S.config.empresa||"Montlac Cap", colecciones };
    await descargar(`Respaldo_Montlac_${hoy()}.json`, JSON.stringify(json, null, 1));
  };
  const f=$("#rs-file"); if(f) f.onchange = async () => {
    const a=f.files?.[0]; if(!a) return;
    try{ const json=JSON.parse(await a.text()); R.plan=respPlan(json); R.archivo={ nombre:a.name, creado:json.creado };
      R.msg = R.plan.length ? null : ["n-warn","El archivo no trae clientes, cotizaciones ni otros datos de la plataforma."]; }
    catch(e){ R.plan=null; R.archivo=null; R.msg=["n-danger","Ese archivo no es una copia de seguridad de esta plataforma."]; }
    R.confirmar=false; pintar();
  };
  $$('input[name="rs-modo"]').forEach(el => el.onchange = () => { R.modo=el.value; pintar(); });
  const re=$("#rs-rest"); if(re) re.onclick = () => { R.confirmar=true; pintar(); };
  const no=$("#rs-no"); if(no) no.onclick = () => { R.confirmar=false; pintar(); };
  const li=$("#rs-limpiar"); if(li) li.onclick = () => { R.plan=null; R.archivo=null; R.msg=null; pintar(); };
  const si=$("#rs-si"); if(si) si.onclick = async () => {
    const lista=respAEscribir(); R.busy=true; pintar(); let ok=0, fallo=null;
    for(const x of lista){ try{ await guardar(x.col, x.id, x.data); ok++; }catch(e){ fallo=e; break; } }
    R.busy=false; R.confirmar=false; R.plan=null; R.archivo=null;
    R.msg = fallo ? ["n-danger",`Se restauraron ${ok} de ${lista.length} documentos. ${errMsg(fallo)}`] : ["n-ok",`Listo: se restauraron ${ok} documento(s).`];
    pintar();
  };
}
