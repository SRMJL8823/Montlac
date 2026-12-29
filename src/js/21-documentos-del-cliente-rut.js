/* --------------------------------------------------------------- documentos del cliente (RUT) */
function seccionDocsCliente(x){
  const e=estudioDe(x.id), docs=e?.docs||[];
  return `<details class="sub" ${S.abrirDocsCli?"open":""} id="det-docs"><summary><b>Documentos del cliente</b>
      <span class="hint">${docs.length?docs.map(d=>esc(d.tipo)).join(" · "):"sin documentos"}</span></summary>
    <div class="stack" style="margin-top:12px">
      ${docs.length?`<div class="tablewrap"><table><tbody>${docs.map(d=>`<tr><td>${esc(d.tipo)}</td><td><a href="/_blob/${esc(d.id)}" target="_blank" rel="noopener">${esc(d.nombre)}</a></td><td class="hint">${fecha(d.cargado)}</td></tr>`).join("")}</tbody></table></div>`:""}
      ${S.assets?`<div class="g3">
        <label class="f"><span>Tipo</span><select id="cd-tipo">${TIPOS_DOC.map(t=>`<option>${t}</option>`).join("")}</select></label>
        <label class="f span2"><span>Archivo (PDF o imagen)</span><input type="file" id="cd-file" accept="application/pdf,image/jpeg,image/png"></label></div>`
        :`<div class="notice n-info">Solo quien puede editar el sistema adjunta archivos. Puedes leer el RUT con Claude sin guardarlo.</div>${S.sample?`<label class="f"><span>RUT (PDF o imagen)</span><input type="file" id="cd-file" accept="application/pdf,image/jpeg,image/png"></label>`:""}`}
      <div class="row">${S.assets?`<button class="btn btn-sm btn-lime" id="cd-up" ${S.subiendo?"disabled":""}>${S.subiendo?"Subiendo…":"Adjuntar"}</button>`:""}
        ${S.sample?`<button class="btn btn-sm btn-primary" id="cd-leer" ${S.iaBusy?"disabled":""}>${S.iaBusy==="rut"?"Leyendo RUT…":"Leer RUT con Claude y llenar la ficha"}</button>`:""}
        <span class="hint">Los documentos también aparecen en su estudio de crédito.</span></div>
    </div></details>`;
}
function rutDe(clienteId){ return (estudioDe(clienteId)?.docs||[]).filter(d=>d.tipo==="RUT").pop() || null; }
function bloqueRUT(x){
  const r = x.id ? rutDe(x.id) : null, f = S.rutFile;
  return `<div class="notice ${r?"n-ok":"n-info"} stack" style="gap:10px">
    <div class="row" style="gap:10px"><b style="font-family:var(--f-display);letter-spacing:.06em;text-transform:uppercase;font-size:12px">RUT del cliente</b>
      ${r?`<span class="pill p-ok"><i></i>Adjunto</span> <a href="/_blob/${esc(r.id)}" target="_blank" rel="noopener">${esc(r.nombre)}</a><span class="hint">cargado ${fecha(r.cargado)}</span>`
         :`<span class="pill p-mute"><i></i>Sin RUT</span><span class="hint">Adjunta el PDF o una foto del RUT. Claude puede leerlo y llenar la ficha.</span>`}</div>
    <div class="row" style="gap:10px">
      <label class="btn btn-sm" style="cursor:pointer">${r?"Reemplazar RUT":"Elegir archivo del RUT"}<input type="file" id="rut-file" accept="application/pdf,image/jpeg,image/png" hidden></label>
      ${f?`<span class="tag">${esc(f.name)}</span>`:""}
      ${S.assets&&f&&x.id?`<button class="btn btn-sm btn-lime" id="rut-up" ${S.subiendo?"disabled":""}>${S.subiendo?"Subiendo…":"Adjuntar RUT"}</button>`:""}
      ${S.sample&&(f||r)?`<button class="btn btn-sm btn-primary" id="rut-leer" ${S.iaBusy?"disabled":""}>${S.iaBusy==="rut"?"Leyendo RUT…":"Leer RUT y llenar la ficha"}</button>`:""}
      ${f&&!x.id?`<span class="hint">El RUT se adjunta al guardar el cliente.</span>`:""}
      ${!S.assets?`<span class="hint">Solo quien puede editar el sistema guarda archivos.</span>`:""}
    </div></div>`;
}
async function adjuntarRUT(clienteId, cliente, file){
  const meta = await subirArchivo(file); meta.tipo = "RUT";
  const c = S.clientes.find(x=>x.id===clienteId) || { id:clienteId, ...cliente };
  const e = estudioDe(clienteId);
  const est = e ? { ...estudioVacio(c), ...clone(e) } : estudioVacio(c);
  ["rut","camara","decision"].forEach(k=>est[k]=est[k]||{}); est.eeff=est.eeff||{act:{},ant:{}};
  est.docs=[...(est.docs||[]), meta]; if(!est.decision.estado) est.decision.estado="Sin estudio";
  await guardar("estudios", clienteId, estudioParaGuardar(est));
  return meta;
}
async function leerRUTenFicha(x, fuente){
  S.iaBusy="rut"; pintar();
  try{
    const out = await leerArchivosClaude([fuente], `Lee este RUT de la DIAN (Colombia) y devuelve SOLO un JSON:
{"razonSocial":"","nit":"con dígito de verificación, formato 900123456-1","direccion":"","ciudad":"","telefono":"","email":"","ciiu":"código y descripción de la actividad principal","responsabilidades":"códigos y nombres"}
Usa null en lo que no aparezca. No inventes datos.`);
    const map={ razonSocial:"nombre", nit:"nit", direccion:"direccion", ciudad:"ciudad", telefono:"telefono", email:"email" }; let n=0;
    for(const [k,dst] of Object.entries(map)) if(out?.[k]){ x[dst]=String(out[k]); n++; }
    if(out?.ciiu && !String(x.notas||"").includes("CIIU")) x.notas = [x.notas, "CIIU: "+out.ciiu].filter(Boolean).join(" · ");
    toast(n?`Claude completó ${n} dato(s) del RUT. Revisa y presiona Guardar.`:"No se encontraron datos en el RUT.");
  }catch(e){ toast(msgClaude(e)); }
  S.iaBusy=null; pintar();
}
function cablearRUT(){
  const x=S.ent?.data; if(!x || S.ent.tipo!=="clientes") return;
  const fi=$("#rut-file"); if(fi) fi.onchange = () => { S.rutFile = fi.files?.[0] || null; pintar(); };
  const up=$("#rut-up"); if(up) up.onclick = async () => {
    S.subiendo=true; pintar();
    try{ await adjuntarRUT(x.id, x, S.rutFile); S.rutFile=null; toast("RUT adjuntado."); }catch(e){ toast(msgSubida(e)); }
    S.subiendo=false; pintar();
  };
  const le=$("#rut-leer"); if(le) le.onclick = async () => {
    const f=S.rutFile, r=x.id?rutDe(x.id):null;
    const fuente = f ? { buf:await f.arrayBuffer(), mime:f.type||(/\.pdf$/i.test(f.name)?"application/pdf":"image/jpeg"), nombre:f.name } : r ? { id:r.id, mime:r.mime, nombre:r.nombre } : null;
    if(!fuente){ toast("Elige el archivo del RUT."); return; }
    await leerRUTenFicha(x, fuente);
  };
}
async function agregarDocCliente(clienteId, meta){
  const c=S.clientes.find(x=>x.id===clienteId); const e=estudioDe(clienteId);
  const est = e ? { ...estudioVacio(c), ...clone(e) } : estudioVacio(c);
  ["rut","camara","decision"].forEach(k=>est[k]=est[k]||{}); est.eeff=est.eeff||{act:{},ant:{}};
  est.docs=[...(est.docs||[]), meta];
  if(!est.decision.estado) est.decision.estado="Sin estudio";
  await guardar("estudios", clienteId, estudioParaGuardar(est));
}
async function subirArchivo(f){
  if(f.size>20*1024*1024) throw { code:"too_large" };
  const type = f.type || (/\.pdf$/i.test(f.name)?"application/pdf":/\.png$/i.test(f.name)?"image/png":"image/jpeg");
  if(!["application/pdf","image/jpeg","image/png"].includes(type)) throw { code:"unsupported_type" };
  const r = await S.assets.upload(f, { type });
  return { id:r.id, nombre:f.name, size:r.sizeBytes||f.size, mime:type, cargado:hoy() };
}
const msgSubida = e => ({ quota_exceeded:"Se llenó el espacio de archivos del sistema.", too_large:"El archivo supera 20 MB.", unsupported_type:"Adjunta un PDF, JPG o PNG.", not_granted:"No tienes permiso para adjuntar archivos." }[e?.code] || errMsg(e));
function cablearDocsCliente(){
  const x=S.ent?.data; if(!x || S.ent.tipo!=="clientes" || S.ent.nuevo) return;
  const det=$("#det-docs"); if(det) det.ontoggle = () => S.abrirDocsCli = det.open;
  const up=$("#cd-up"); if(up) up.onclick = async () => {
    const f=$("#cd-file")?.files?.[0]; if(!f){ toast("Elige el archivo."); return; }
    S.subiendo=true; pintar();
    try{ const meta=await subirArchivo(f); meta.tipo=$("#cd-tipo").value; await agregarDocCliente(x.id, meta); toast(`${meta.tipo} adjuntado.`); }
    catch(e){ toast(msgSubida(e)); }
    S.subiendo=false; S.abrirDocsCli=true; pintar();
  };
  const le=$("#cd-leer"); if(le) le.onclick = async () => {
    let fuente=null; const f=$("#cd-file")?.files?.[0];
    if(f) fuente={ buf:await f.arrayBuffer(), mime:f.type||"application/pdf", nombre:f.name };
    else { const r=(estudioDe(x.id)?.docs||[]).filter(d=>d.tipo==="RUT").pop(); if(r) fuente={ id:r.id, mime:r.mime, nombre:r.nombre }; }
    if(!fuente){ toast("Elige el archivo del RUT o adjúntalo primero."); return; }
    S.iaBusy="rut"; pintar();
    try{
      const out = await leerArchivosClaude([fuente], `Lee este RUT de la DIAN (Colombia) y devuelve SOLO un JSON:
{"razonSocial":"","nit":"con dígito de verificación, formato 900123456-1","direccion":"","ciudad":"","telefono":"","email":"","ciiu":"código y descripción de la actividad principal","responsabilidades":"códigos y nombres"}
Usa null en lo que no aparezca. No inventes datos.`);
      const map={ razonSocial:"nombre", nit:"nit", direccion:"direccion", ciudad:"ciudad", telefono:"telefono", email:"email" }; let n=0;
      for(const [k,dst] of Object.entries(map)) if(out?.[k]){ x[dst]=String(out[k]); n++; }
      if(out?.ciiu) x.notas = [x.notas, "CIIU: "+out.ciiu].filter(Boolean).join(" · ");
      toast(n?`Claude completó ${n} dato(s) del RUT. Revisa y presiona Guardar.`:"No se encontraron datos en el RUT.");
    }catch(e){ toast(msgClaude(e)); }
    S.iaBusy=null; pintar();
  };
}

