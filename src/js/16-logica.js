/* --------------------------------------------------------------- lógica */
CABLES.credito = () => {
  if(!S.cred){
    const q=$("#f-q"); if(q) q.oninput = () => { S.f.q=q.value; pintar(); };
    const e=$("#f-estado"); if(e) e.onchange = () => { S.f.estado=e.value; pintar(); };
    $$("[data-cred]").forEach(tr => tr.onclick = () => abrirEstudio(tr.dataset.cred));
    return;
  }
  const est=S.cred;
  $("#cr-volver").onclick = () => { S.cred=null; S.iaMsg=null; S.confirmar=null; pintar(); };
  $$("[data-rut]").forEach(el => el.oninput = () => { est.rut[el.dataset.rut]=el.value; });
  $$("[data-rut]").forEach(el => el.onchange = () => pintar());
  $$("[data-cam]").forEach(el => el.onchange = () => { est.camara[el.dataset.cam]=el.value; pintar(); });
  $$("[data-ef]").forEach(el => {
    el.oninput = () => { const v=el.value===""?null:Number(el.value); est.eeff[el.dataset.ef][el.dataset.k]=v;
      const h=$(`#efh-${el.dataset.ef}-${el.dataset.k}`); if(h) h.textContent = v?fmt$(v):""; };
    el.onchange = () => pintar();
  });
  const dce=$("#dc-estado"); dce.onchange = () => { est.decision.estado=dce.value;
    if(dce.value==="Aprobado" && !n0(est.decision.plazo)) est.decision.plazo=30;
    if(dce.value!=="Aprobado"){ est.decision.cupo=0; est.decision.plazo=0; } pintar(); };
  const dcc=$("#dc-cupo"); dcc.oninput = () => est.decision.cupo=n0(dcc.value);
  const dcp=$("#dc-plazo"); dcp.onchange = () => est.decision.plazo=clampPlazo(dcp.value);
  $("#dc-rev").onchange = e => est.decision.revision=e.target.value;
  $("#dc-com").oninput = e => est.decision.comentario=e.target.value;
  $("#dc-sug").onclick = () => { const an=analizar(est,est.clienteId); Object.assign(est.decision,{ estado:"Aprobado", cupo:an.cupo, plazo:clampPlazo(an.plazo) }); pintar(); };
  $("#cr-guardar").onclick = () => guardarEstudio();
  const pdf=$("#cr-pdf"); if(pdf) pdf.onclick = () => pdfEstudio(est);
  const up=$("#up-go"); if(up) up.onclick = () => subirDoc();
  $$("[data-qdoc]").forEach(b => b.onclick = () => { S.confirmar="doc:"+b.dataset.qdoc; pintar(); });
  const qs=$("#qd-si"); if(qs) qs.onclick = () => quitarDoc(+S.confirmar.slice(4));
  const qn=$("#qd-no"); if(qn) qn.onclick = () => { S.confirmar=null; pintar(); };
  const il=$("#ia-leer"); if(il) il.onclick = () => leerConClaude();
  const ic=$("#ia-concepto"); if(ic) ic.onclick = () => conceptoClaude();
};
function abrirEstudio(clienteId){
  const c=S.clientes.find(x=>x.id===clienteId); if(!c) return;
  const e=estudioDe(clienteId);
  S.cred = e ? { ...estudioVacio(c), ...clone(e), _nuevo:false } : estudioVacio(c);
  ["rut","camara","decision"].forEach(k=>S.cred[k]=S.cred[k]||{});
  S.cred.eeff = S.cred.eeff||{}; S.cred.eeff.act=S.cred.eeff.act||{}; S.cred.eeff.ant=S.cred.eeff.ant||{}; S.cred.docs=S.cred.docs||[];
  S.tab="credito"; S.iaMsg=null; S.confirmar=null; pintar(); window.scrollTo(0,0);
}
function estudioParaGuardar(est){
  const o=clone(est); delete o._nuevo; delete o.id;
  o.decision.plazo = o.decision.estado==="Aprobado" ? clampPlazo(o.decision.plazo) : 0;
  if(o.decision.estado!=="Aprobado") o.decision.cupo = 0;
  const an=analizar(est,est.clienteId); o.resultado={ score:an.score, cat:an.cat, cupoSugerido:an.cupo, plazoSugerido:an.plazo, completo:an.completo };
  o.actualizado=new Date().toISOString(); o.autorId=S.meId||o.autorId||"";
  return o;
}
async function guardarEstudio(silencioso){
  const est=S.cred, prev=estudioDe(est.clienteId);
  if(est.decision.estado==="Aprobado" && !n0(est.decision.cupo)){ toast("Escribe el cupo aprobado o usa el sugerido."); return false; }
  const cambioDecision = !prev || ["estado","cupo","plazo"].some(k=>String(prev.decision?.[k]??"")!==String(est.decision[k]??""));
  if(cambioDecision){ est.decision.fecha=hoy(); est.decision.historial=[...(prev?.decision?.historial||[]), ...(prev?.decision?.estado?[{ fecha:prev.decision.fecha||"", estado:prev.decision.estado, cupo:prev.decision.cupo, plazo:prev.decision.plazo }]:[])].slice(-20); }
  try{
    await guardar("estudios", est.clienteId, estudioParaGuardar(est));
    const c=S.clientes.find(x=>x.id===est.clienteId);
    if(c && cambioDecision){ const aprob=est.decision.estado==="Aprobado"; const o={...c}; delete o.id;
      Object.assign(o,{ cupo:aprob?n0(est.decision.cupo):0, plazo:aprob?clampPlazo(est.decision.plazo):0, credito:est.decision.estado });
      await guardar("clientes", c.id, o); }
    est._nuevo=false; if(!silencioso){ toast("Estudio guardado."); pintar(); } return true;
  }catch(e){ toast(errMsg(e)); return false; }
}
async function subirDoc(){
  const f=$("#up-file")?.files?.[0]; if(!f){ toast("Elige el archivo que quieres adjuntar."); return; }
  if(f.size>20*1024*1024){ toast("El archivo supera 20 MB."); return; }
  const type = f.type || (/\.pdf$/i.test(f.name)?"application/pdf":/\.png$/i.test(f.name)?"image/png":"image/jpeg");
  if(!["application/pdf","image/jpeg","image/png"].includes(type)){ toast("Adjunta un PDF, JPG o PNG."); return; }
  const tipo=$("#up-tipo").value, fechaDoc=$("#up-fecha").value;
  S.subiendo=true; pintar();
  try{
    const r = await S.assets.upload(f, { type });
    S.cred.docs.push({ id:r.id, tipo, nombre:f.name, size:r.sizeBytes||f.size, mime:type, fechaDoc, cargado:hoy() });
    if(tipo==="Cámara de Comercio" && fechaDoc && !S.cred.camara.fechaExpedicion) S.cred.camara.fechaExpedicion=fechaDoc;
    if(tipo==="RUT" && fechaDoc && !S.cred.rut.fechaDocumento) S.cred.rut.fechaDocumento=fechaDoc;
    if(S.cred.decision.estado==="Sin estudio") S.cred.decision.estado="En estudio";
    S.subiendo=false;
    if(await guardarEstudio(true)) toast(`${tipo} adjuntado.`);
  }catch(e){
    S.subiendo=false;
    toast({ quota_exceeded:"Se llenó el espacio de archivos del sistema.", too_large:"El archivo es demasiado grande.", unsupported_type:"Ese tipo de archivo no se admite. Usa PDF, JPG o PNG.", not_granted:"No tienes permiso para adjuntar archivos." }[e?.code] || "No se pudo adjuntar el archivo.");
  }
  pintar();
}
async function quitarDoc(i){
  const d=S.cred.docs[i]; if(!d) return;
  try{ await S.assets.delete(d.id); }catch(e){ if(e?.code!=="not_found") console.warn("assets.delete", e?.code); }
  S.cred.docs.splice(i,1); S.confirmar=null;
  if(await guardarEstudio(true)) toast("Documento quitado.");
  pintar();
}

