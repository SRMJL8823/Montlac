/* --------------------------------------------------------------- firma de recepción */
let FIRMA = { trazos:[], actual:null };
function bloqueRecepcion(d){
  if(d._nuevo) return `<section class="card"><div class="card-h"><h2>Recepción de mercancía</h2></div><div class="card-b"><p class="hint" style="margin:0">Guarda la remisión para registrar la firma de recibido.</p></div></section>`;
  const r=d.recepcion;
  if(r?.firma){
    const nov=(r.items||[]).filter(i=>n0(i.recibida)!==n0(d.items[i.i]?.cantidad) || i.novedad);
    return `<section class="card"><div class="card-h"><h2>Recepción de mercancía</h2><span class="pill p-ok spacer"><i></i>Firmada</span></div><div class="card-b stack">
      <div class="split">
        <div class="contact"><span class="hint">Recibido por</span><b>${esc(r.nombre)}</b><span>C.C. ${esc(r.cc)}${r.cargo?" · "+esc(r.cargo):""}</span>
          <span>${fechaHora(r.fechaHora)}</span>${r.observaciones?`<span>Observaciones: ${esc(r.observaciones)}</span>`:""}
          <span class="hint">Código de verificación <span class="tag">${esc(String(r.hash||"").slice(0,16).toUpperCase())}</span></span></div>
        <div class="firmabox" style="height:auto;border-style:solid"><img src="${r.firma}" alt="Firma de ${esc(r.nombre)}" style="display:block;width:100%;height:auto"></div>
      </div>
      ${nov.length?`<div class="notice n-warn">Novedades: ${nov.map(i=>`${esc(d.items[i.i]?.descripcion||"")} ${esc(d.items[i.i]?.presentacion||"")}: recibidas ${fmtN(i.recibida)} de ${fmtN(d.items[i.i]?.cantidad)}${i.novedad?" ("+esc(i.novedad)+")":""}`).join(" · ")}</div>`:`<div class="notice n-ok">Mercancía recibida completa.</div>`}
      ${(d.envios||[]).length?`<p class="hint" style="margin:0">Enviada por correo: ${d.envios.map(e=>`${esc(e.a)} el ${fechaHora(e.fecha)}`).join(" · ")}</p>`:""}
      <div class="row"><button class="btn btn-lime" id="rc-enviar">Enviar copia firmada al cliente</button><button class="btn" id="rc-pdf">Descargar copia firmada</button>
        <button class="btn btn-danger btn-sm spacer" id="rc-anular">Anular firma</button></div>
      ${S.confirmar==="firma"?`<div class="confirm">¿Anular la firma? La remisión vuelve a «En ruta» y se debe firmar de nuevo. <button class="btn btn-sm btn-danger" id="rc-anular-si">Anular</button><button class="btn btn-sm" id="rc-anular-no">Cancelar</button></div>`:""}
    </div></section>`;
  }
  const R=S.recep||(S.recep={ nombre:d.recibidoPor||d.cliente?.contacto||"", cc:d.recibidoCc||"", cargo:"", email:d.cliente?.email||"", observaciones:"", enviar:true,
                              items:d.items.map((it,i)=>({ i, recibida:n0(it.cantidad), novedad:"" })), remId:d.id });
  return `<section class="card"><div class="card-h"><h2>Recepción de mercancía</h2><span class="pill p-warn spacer"><i></i>Pendiente de firma</span></div><div class="card-b stack">
    <p class="hint" style="margin:0">Quien recibe revisa las cantidades, escribe sus datos y firma en el recuadro con el dedo o el mouse.</p>
    <div class="tablewrap"><table class="items"><thead><tr><th>Producto</th><th class="r">Despachado</th><th class="r">Recibido</th><th>Novedad</th></tr></thead><tbody>
      ${d.items.map((it,i)=>`<tr><td>${esc(it.descripcion)} · ${esc(it.presentacion)}</td><td class="r num">${fmtQ(it.cantidad)}</td>
        <td class="r"><input class="w-qty" type="number" min="0" id="rc-q-${i}" data-rcq="${i}" value="${esc(R.items[i]?.recibida??it.cantidad)}"></td>
        <td><input type="text" id="rc-n-${i}" data-rcn="${i}" value="${esc(R.items[i]?.novedad||"")}" placeholder="Averiado, faltante…"></td></tr>`).join("")}</tbody></table></div>
    <div class="g4">
      <label class="f"><span>Nombre de quien recibe</span><input type="text" id="rc-nombre" data-rc="nombre" value="${esc(R.nombre)}"></label>
      <label class="f"><span>Cédula</span><input type="text" id="rc-cc" data-rc="cc" value="${esc(R.cc)}"></label>
      <label class="f"><span>Cargo</span><input type="text" id="rc-cargo" data-rc="cargo" value="${esc(R.cargo)}"></label>
      <label class="f"><span>Correo para la copia</span><input type="email" id="rc-email" data-rc="email" value="${esc(R.email)}"></label>
      <label class="f span2"><span>Observaciones de la entrega</span><input type="text" id="rc-obs" data-rc="observaciones" value="${esc(R.observaciones)}"></label></div>
    <div><div class="firmabox"><canvas id="firma"></canvas><span class="firmahint">Firma aquí</span></div>
      <div class="row" style="margin-top:8px"><button class="btn btn-sm" id="firma-limpiar">Borrar firma</button>
        ${S.mcp?`<label class="row" style="gap:6px;font-size:13px"><input type="checkbox" id="rc-env" ${R.enviar?"checked":""}> Enviar copia firmada al correo al confirmar</label>`:""}</div></div>
    <p class="hint" style="margin:0">Al confirmar se guarda la firma con fecha y hora, la remisión pasa a «Entregada» y se genera un código de verificación del documento.</p>
    <div class="row"><button class="btn btn-primary" id="rc-ok" ${S.firmando?"disabled":""}>${S.firmando?"Guardando…":"Confirmar recepción y firmar"}</button></div>
  </div></section>`;
}
function fechaHora(iso){ if(!iso) return "—"; const d=new Date(iso); return isNaN(d)?iso:d.toLocaleString("es-CO",{ dateStyle:"medium", timeStyle:"short" }); }
function prepararFirma(){
  const cv=$("#firma"); if(!cv) return;
  const box=cv.parentElement, dpr=window.devicePixelRatio||1, w=box.clientWidth, h=box.clientHeight;
  cv.width=w*dpr; cv.height=h*dpr; const ctx=cv.getContext("2d"); ctx.scale(dpr,dpr);
  const dibujar = () => { ctx.clearRect(0,0,w,h); ctx.lineCap="round"; ctx.lineJoin="round"; ctx.strokeStyle="#1d1d35"; ctx.lineWidth=2.2;
    [...FIRMA.trazos, FIRMA.actual].filter(Boolean).forEach(t=>{ ctx.beginPath(); t.forEach(([x,y],k)=> k?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h)); if(t.length===1) ctx.lineTo(t[0][0]*w+0.1,t[0][1]*h); ctx.stroke(); }); };
  const pos = e => { const r=cv.getBoundingClientRect(); return [(e.clientX-r.left)/r.width, (e.clientY-r.top)/r.height]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); FIRMA.actual=[pos(e)]; box.querySelector(".firmahint")?.remove(); dibujar(); };
  cv.onpointermove = e => { if(!FIRMA.actual) return; FIRMA.actual.push(pos(e)); dibujar(); };
  cv.onpointerup = cv.onpointercancel = () => { if(FIRMA.actual){ FIRMA.trazos.push(FIRMA.actual); FIRMA.actual=null; } };
  if(FIRMA.trazos.length) box.querySelector(".firmahint")?.remove();
  dibujar();
}
function firmaPNG(){
  const W=600, H=200, cv=document.createElement("canvas"); cv.width=W; cv.height=H; const ctx=cv.getContext("2d");
  ctx.fillStyle="#fff"; ctx.fillRect(0,0,W,H); ctx.lineCap="round"; ctx.lineJoin="round"; ctx.strokeStyle="#1d1d35"; ctx.lineWidth=3;
  FIRMA.trazos.forEach(t=>{ ctx.beginPath(); t.forEach(([x,y],k)=> k?ctx.lineTo(x*W,y*H):ctx.moveTo(x*W,y*H)); if(t.length===1) ctx.lineTo(t[0][0]*W+0.5,t[0][1]*H); ctx.stroke(); });
  return cv.toDataURL("image/png");
}
async function sha256(txt){
  try{ const b=await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); }
  catch(_){ let h=0; for(const ch of txt) h=(h*31+ch.charCodeAt(0))|0; return (h>>>0).toString(16).padStart(16,"0"); }
}
function cablearRecepcion(d){
  if(d._nuevo) return;
  if(S.recep && S.recep.remId!==d.id){ S.recep=null; FIRMA={ trazos:[], actual:null }; pintar(); return; }
  prepararFirma();
  const R=S.recep;
  if(R){
    $$("[data-rc]").forEach(el => el.oninput = () => R[el.dataset.rc]=el.value);
    $$("[data-rcq]").forEach(el => el.oninput = () => R.items[+el.dataset.rcq].recibida=n0(el.value));
    $$("[data-rcn]").forEach(el => el.oninput = () => R.items[+el.dataset.rcn].novedad=el.value);
    const ev=$("#rc-env"); if(ev) ev.onchange = () => R.enviar=ev.checked;
  }
  const lm=$("#firma-limpiar"); if(lm) lm.onclick = () => { FIRMA={ trazos:[], actual:null }; pintar(); };
  const ok=$("#rc-ok"); if(ok) ok.onclick = async () => {
    if(!R.nombre.trim() || !R.cc.trim()){ toast("Escribe el nombre y la cédula de quien recibe."); return; }
    if(FIRMA.trazos.reduce((s,t)=>s+t.length,0) < 8){ toast("Falta la firma de quien recibe."); return; }
    if(R.enviar && S.mcp && !/^\S+@\S+\.\S+$/.test(R.email||"")){ toast("Escribe un correo válido para enviar la copia, o desmarca el envío."); return; }
    S.firmando=true; pintar();
    const rec = { nombre:R.nombre.trim(), cc:R.cc.trim(), cargo:R.cargo.trim(), email:(R.email||"").trim(), observaciones:R.observaciones.trim(),
                  items:R.items.map(i=>({ i:i.i, recibida:n0(i.recibida), novedad:(i.novedad||"").trim() })), fechaHora:new Date().toISOString(),
                  firma:firmaPNG(), registradoPor:S.meId||"" };
    rec.hash = await sha256(JSON.stringify({ numero:d.numero, nit:d.cliente?.nit||"", items:d.items.map(i=>[i.descripcion,i.presentacion,n0(i.cantidad)]), rec:{ ...rec, firma:rec.firma.length } }) + rec.firma);
    const nuevo = { ...d, recepcion:rec, estado:"Entregada", fechaEntrega:hoy(), recibidoPor:rec.nombre, recibidoCc:rec.cc };
    try{
      await guardar("remisiones", d.id, limpiar(nuevo));
      Object.assign(d, nuevo); delete d._nuevo;
      const enviar=R.enviar && S.mcp && rec.email; S.recep=null; FIRMA={ trazos:[], actual:null }; S.firmando=false;
      toast("Recepción firmada y guardada."); pintar();
      if(enviar) await enviarCorreo("rem", d, rec.email);
    }catch(e){ S.firmando=false; toast(errMsg(e)); pintar(); }
  };
  const en=$("#rc-enviar"); if(en) en.onclick = () => { S.correo={ a:d.recepcion?.email||d.cliente?.email||"", cc:S.config.email||"" }; pintar(); window.scrollTo(0,0); };
  const pd=$("#rc-pdf"); if(pd) pd.onclick = () => generarPDF("rem", d);
  const an=$("#rc-anular"); if(an) an.onclick = () => { S.confirmar="firma"; pintar(); };
  const as=$("#rc-anular-si"); if(as) as.onclick = async () => {
    const nuevo={ ...d, estado:"En ruta", fechaEntrega:"", recibidoPor:"", recibidoCc:"",
      anulaciones:[...(d.anulaciones||[]), { fecha:new Date().toISOString(), por:S.meId||"", nombre:d.recepcion?.nombre, hash:d.recepcion?.hash }] };
    delete nuevo.recepcion;
    try{ await guardar("remisiones", d.id, limpiar(nuevo)); S.edit=clone({ ...nuevo, id:d.id }); S.confirmar=null; toast("Firma anulada."); pintar(); }catch(e){ toast(errMsg(e)); }
  };
  const ans=$("#rc-anular-no"); if(ans) ans.onclick = () => { S.confirmar=null; pintar(); };
}

