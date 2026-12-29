/* --------------------------------------------------------------- correo (Gmail del usuario) */
function bloqueCorreo(tipo, d){
  if(!S.correo) return "";
  return `<section class="card" style="margin-bottom:14px"><div class="card-h"><h2>${tipo==="cot"?"Enviar oferta":"Enviar por correo"}</h2><span class="hint spacer">Sale desde tu Gmail con el PDF adjunto${S.config.email?` · copia a ${esc(S.config.email)}`:""}</span></div><div class="card-b stack">
    <div class="g3"><label class="f"><span>Para</span><input type="email" id="co-a" value="${esc(S.correo.a)}" placeholder="cliente@empresa.com"></label>
      <label class="f"><span>Copia (opcional)</span><input type="email" id="co-cc" value="${esc(S.correo.cc)}"></label>
      <label class="f"><span>Asunto</span><input type="text" id="co-as" value="${esc(S.correo.asunto ?? asuntoCorreo(tipo,d))}"></label></div>
    <label class="f"><span>Mensaje para el cliente (opcional)</span><textarea id="co-nota" placeholder="Ej. Según lo conversado, le comparto la oferta para la obra…">${esc(S.correo.nota||"")}</textarea></label>
    ${!d.cliente?.email&&tipo!=="oc"?`<p class="hint" style="margin:0">Este cliente no tiene correo en su ficha. Escríbelo arriba; para guardarlo, edita el cliente.</p>`:""}
    <div class="row"><button class="btn btn-primary" id="co-env" ${S.enviando?"disabled":""}>${S.enviando?"Enviando…":"Enviar"}</button><button class="btn" id="co-cancel">Cancelar</button></div>
  </div></section>`;
}
function asuntoCorreo(tipo, d){
  const emp=S.config.empresa||"Montlac Cap";
  if(tipo==="rem" && d.recepcion?.firma) return `${emp} · Constancia de recepción de mercancía ${d.numero}`;
  if(tipo==="cot") return `Oferta comercial ${d.numero} · ${emp}${d.cliente?.nombre?" · "+d.cliente.nombre:""}`;
  return `${emp} · ${TIPOS[tipo].titulo} ${d.numero}`;
}
function cablearCorreo(tipo, d){
  const env=$("#co-env"); if(!env) return;
  $("#co-a").oninput = e => S.correo.a=e.target.value; $("#co-cc").oninput = e => S.correo.cc=e.target.value; $("#co-as").oninput = e => S.correo.asunto=e.target.value;
  const nt=$("#co-nota"); if(nt) nt.oninput = e => S.correo.nota=e.target.value;
  $("#co-cancel").onclick = () => { S.correo=null; pintar(); };
  env.onclick = async () => { const ok = await enviarCorreo(tipo, d, S.correo.a, S.correo.cc, S.correo.asunto); if(ok){ S.correo=null; pintar(); } };
}
function htmlCorreo(tipo, d){
  const c=d.cliente||d.proveedor||{}, emp=esc(S.config.empresa||"Montlac Cap"), r=d.recepcion;
  const saludo = `Hola${c.contacto?" "+esc(c.contacto):""},`;
  let cuerpo;
  if(tipo==="rem" && r?.firma){
    cuerpo = `<p>Adjuntamos la constancia de recepción de la mercancía de la remisión <b>${esc(d.numero)}</b>.</p>
      <table cellpadding="6" style="border-collapse:collapse;font-size:14px">
      <tr><td style="color:#6c6c84">Recibido por</td><td><b>${esc(r.nombre)}</b> · C.C. ${esc(r.cc)}${r.cargo?" · "+esc(r.cargo):""}</td></tr>
      <tr><td style="color:#6c6c84">Fecha y hora</td><td>${esc(fechaHora(r.fechaHora))}</td></tr>
      <tr><td style="color:#6c6c84">Unidades</td><td>${fmtN(r.items.reduce((s,i)=>s+n0(i.recibida),0))} recibidas de ${fmtN(d.items.reduce((s,i)=>s+n0(i.cantidad),0))} despachadas</td></tr>
      <tr><td style="color:#6c6c84">Código de verificación</td><td style="font-family:monospace">${esc(String(r.hash).slice(0,16).toUpperCase())}</td></tr></table>
      <p>La firma de quien recibe va en el PDF adjunto.</p>`;
  } else if(tipo==="cot"){
    const t=totales(d), td='style="padding:6px 8px;border-bottom:1px solid #EBEDF2"', tdr='style="padding:6px 8px;border-bottom:1px solid #EBEDF2;text-align:right;white-space:nowrap"';
    cuerpo = `<p>Con gusto le compartimos nuestra oferta comercial <b>${esc(d.numero)}</b>, válida hasta el <b>${esc(fecha(sumarDias(d.fecha,d.validez)))}</b>.</p>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:13px;margin:6px 0 4px">
        <tr style="background:#3B3B5A;color:#fff"><td style="padding:7px 8px">Producto</td><td style="padding:7px 8px;text-align:right">Cant.</td><td style="padding:7px 8px;text-align:right">Total</td></tr>
        ${d.items.map(it=>`<tr><td ${td}>${esc(it.descripcion)} · ${esc(it.presentacion)}</td><td ${tdr}>${fmtQ(it.cantidad)}</td><td ${tdr}>${esc(fmt$(n0(it.cantidad)*n0(it.precio)*(1-n0(it.desc)/100)))}</td></tr>`).join("")}
        <tr><td ${td} colspan="2">Subtotal antes de IVA</td><td ${tdr}>${esc(fmt$(t.base))}</td></tr>
        <tr><td ${td} colspan="2">IVA ${fmtN(t.ivaPct)}%</td><td ${tdr}>${esc(fmt$(t.iva))}</td></tr>
        <tr><td style="padding:8px;font-weight:700" colspan="2">Total</td><td style="padding:8px;font-weight:700;text-align:right">${esc(fmt$(t.total))}</td></tr></table>
      <p style="font-size:12.5px;color:#45455F">${esc(S.config.terminos||"")}</p>
      <p>El detalle completo va en el PDF adjunto. Para confirmar su pedido responda este correo${S.config.email?` o escríbanos a <b>${esc(S.config.email)}</b>`:""}${S.config.telefono?` · ${esc(S.config.telefono)}`:""}.</p>`;
  } else {
    const t=totales(d);
    cuerpo = `<p>Adjuntamos ${tipo==="oc"?"nuestra":"la"} ${esc(TIPOS[tipo].titulo.toLowerCase())} <b>${esc(d.numero)}</b> del ${esc(fecha(d.fecha))}${tipo!=="rem"?` por un total de <b>${esc(fmt$(t.total))}</b> (IVA incluido)`:""}.</p>`;
  }
  if(S.correo?.nota) cuerpo = `<p>${esc(S.correo.nota).replace(/\n/g,"<br>")}</p>` + cuerpo;
  const ff = "Montserrat,Arial,sans-serif";
  return `<div style="font-family:'Open Sans',Arial,sans-serif;color:#25253D;max-width:580px;font-size:14px;line-height:1.6">
    <div style="height:5px;background:#3B3B5A;background-image:linear-gradient(45deg,#3B3B5A 0%,#03FFFF 52%,#54EE23 100%)"></div>
    <div style="padding:20px 4px 8px">
      <div style="font-family:${ff};font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#6A6B82;font-weight:600">${esc(tipo==="rem"&&r?.firma?"Constancia de recepción":TIPOS[tipo].titulo)} · ${esc(d.numero)}</div>
      <p>${saludo}</p>${cuerpo}<p>Quedamos atentos.</p></div>
    <table cellpadding="0" cellspacing="0" style="border-top:1px solid #DDE0E8;padding-top:14px;margin-top:6px;width:100%"><tr>
      <td style="padding-top:14px;vertical-align:top;width:156px"><img src="cid:att1" width="140" alt="Montlac — Building better together" style="display:block;width:140px;height:auto"></td>
      <td style="padding-top:14px;padding-left:14px;border-left:1px solid #DDE0E8;font-size:12px;color:#45455F">
        <b style="font-family:${ff};color:#25253D;font-size:12.5px">${emp}</b><br>${esc(S.config.actividad||"")} · NIT ${esc(S.config.nit||"")}<br>
        ${esc(S.config.email||"")}${S.config.telefono?" · "+esc(S.config.telefono):""} · www.montlac.com<br>
        <span style="font-family:${ff};font-size:9px;letter-spacing:2px;text-transform:uppercase;color:#6A6B82">Productos GMI · una marca de Montlac</span></td></tr></table></div>`;
}
function b64DeBuffer(buf){ let s=""; const u=new Uint8Array(buf); for(let i=0;i<u.length;i+=0x8000) s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000)); return btoa(s); }
async function enviarCorreo(tipo, d, a, cc, asunto){
  const para=String(a||"").split(/[,;\s]+/).filter(Boolean), copia=String(cc||"").split(/[,;\s]+/).filter(Boolean);
  if(!para.length || !para.every(x=>/^\S+@\S+\.\S+$/.test(x))){ toast("Escribe un correo válido."); return false; }
  if(!S.mcp){ toast("El envío por Gmail no está disponible en esta vista. Descarga el PDF y envíalo tú."); return false; }
  S.enviando=true; pintar();
  try{
    const res = await construirPDF(tipo, d); if(!res){ S.enviando=false; pintar(); return false; }
    const buf = res.d.output("arraybuffer");
    let fileArgs=false; try{ fileArgs = !!(await S.mcp.listTools())?.fileArgs; }catch(_){}
    const content = fileArgs ? { $file:{ data:buf, name:res.nombre, type:"application/pdf" } } : b64DeBuffer(buf);
    if(!fileArgs && buf.byteLength > 700*1024){ toast("El PDF es demasiado grande para enviarlo desde aquí. Descárgalo y envíalo tú."); S.enviando=false; pintar(); return false; }
    await S.mcp.callTool("Gmail","send_message",{ to:para, ...(copia.length?{ cc:copia }:{}), subject:asunto||asuntoCorreo(tipo,d),
      htmlBody:htmlCorreo(tipo,d), body:`Adjuntamos ${TIPOS[tipo].titulo.toLowerCase()} ${d.numero}. ${S.config.empresa||""}`,
      attachments:[{ filename:res.nombre, mimeType:"application/pdf", content },
                   { filename:"montlac.png", mimeType:"image/png", inline:true, content:MTL_H_MAIL.split(",")[1] }] });
    const envios=[...(d.envios||[]), { fecha:new Date().toISOString(), a:para.join(", "), asunto:asunto||asuntoCorreo(tipo,d), por:S.meId||"" }];
    d.envios=envios;
    try{ const actual=S[TIPOS[tipo].col].find(x=>x.id===d.id);
      // La copia de la base puede no traer aún la firma recién guardada: se usa la más reciente.
      const base = actual && (actual.recepcion?.hash||"")===(d.recepcion?.hash||"") ? actual : d;
      const estado = tipo==="cot" && base.estado==="Borrador" ? { estado:"Enviada" } : {};
      if(estado.estado) d.estado="Enviada";
      await guardar(TIPOS[tipo].col, d.id, limpiar({ ...base, envios, ...estado })); }catch(_){}
    toast(`Correo enviado a ${para.join(", ")}.`); S.enviando=false; pintar(); return true;
  }catch(e){
    S.enviando=false; pintar();
    toast(({ server_not_connected:"Gmail no está conectado. Agrégalo en claude.ai → Configuración → Conectores.", needs_reauth:"Reconecta Gmail en claude.ai → Configuración → Conectores.",
      not_in_manifest:"No se dio permiso para usar Gmail en esta página.", approval_required:"Enviar correo necesita tu aprobación; ábrelo en claude.ai y permite Gmail.",
      blocked_by_policy:"Tu organización no permite enviar correo desde aquí.", selection_required:"Elige cuál cuenta de Gmail usar en el aviso de claude.ai.",
      tool_error:"Gmail rechazó el envío: "+(e?.message||"").slice(0,120), server_unavailable:"No hubo respuesta de Gmail. Revisa tu carpeta Enviados antes de reintentar.",
      upstream_error:"No se confirmó el envío. Revisa tu carpeta Enviados antes de reintentar." })[e?.code] || "No se pudo enviar el correo. Revisa tu carpeta Enviados antes de reintentar.");
    return false;
  }
}

