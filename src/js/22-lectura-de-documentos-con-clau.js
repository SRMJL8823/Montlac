/* --------------------------------------------------------------- lectura de documentos con Claude */
async function contenidoDe(buf, mime, maxImgs){
  const imgs=[]; let texto="";
  if(mime==="application/pdf" && window.pdfjsLib){
    const pdf = await pdfjsLib.getDocument({ data:new Uint8Array(buf), isEvalSupported:false }).promise;
    const n = Math.min(pdf.numPages, 8);
    for(let p=1;p<=n;p++){ const pg=await pdf.getPage(p); const tc=await pg.getTextContent(); texto += `\n[página ${p}]\n` + tc.items.map(i=>i.str).join(" "); }
    if(texto.replace(/\[página \d+\]|\s/g,"").length < 150 && maxImgs>0){
      for(let p=1;p<=Math.min(pdf.numPages,maxImgs);p++){
        const pg=await pdf.getPage(p), vp=pg.getViewport({ scale:1.6 }), cv=document.createElement("canvas");
        cv.width=vp.width; cv.height=vp.height; await pg.render({ canvasContext:cv.getContext("2d"), viewport:vp }).promise;
        imgs.push(await new Promise(r=>cv.toBlob(r,"image/jpeg",0.85)));
      }
    }
  } else if(String(mime).startsWith("image/") && maxImgs>0){
    imgs.push(new Blob([buf], { type:mime }));
  }
  return { texto:texto.slice(0,14000), imgs };
}
/** fuentes: [{id?, buf?, mime, nombre}] → JSON de Claude */
async function leerArchivosClaude(fuentes, instruccion){
  if(!S.sample) throw { code:"not_granted" };
  const lim = await S.sample.limits().catch(()=>null);
  let cupo = lim?.images ? lim.images.maxCount : 0;
  const partes=[], imagenes=[];
  for(const f of fuentes){
    let buf=f.buf; if(!buf){ const r=await fetch("/_blob/"+f.id); if(!r.ok) throw { code:"fetch" }; buf=await r.arrayBuffer(); }
    const { texto, imgs } = await contenidoDe(buf, f.mime, Math.min(cupo,3));
    imgs.forEach(b=>{ if(cupo>0 && (!lim.images.maxInputBytes || b.size<=lim.images.maxInputBytes)){ imagenes.push(b); cupo--; } });
    if(texto.replace(/\[página \d+\]|\s/g,"").length>=150) partes.push(`### Archivo: ${f.nombre}\n${texto}`);
    else if(imgs.length) partes.push(`### Archivo: ${f.nombre} (escaneado, va como imagen)`);
  }
  if(!partes.length) throw { code:"sin_texto" };
  return await S.sample.json(`${instruccion}\n\n${partes.join("\n\n")}`, { modelTier:"default", ...(imagenes.length?{ images:imagenes }:{}) });
}
const msgClaude = e => ({ not_granted:"No se dio permiso para usar Claude en esta página.", rate_limited:"Claude está ocupado. Intenta en un momento.", invalid_json:"Claude no devolvió datos legibles. Intenta de nuevo.",
  prompt_too_large:"El documento es demasiado largo.", sin_texto:"No se pudo leer el documento. Si es una foto o escaneo, prueba con una imagen más nítida.", fetch:"No se pudo abrir el archivo adjunto." }[e?.code] || "No se pudo leer el documento.");

const ADJ_TIPOS = { cot:["Orden de compra del cliente","Otro"], ven:["Orden de compra del cliente","Factura","Otro"],
                    rem:["Remisión / soporte de entrega","Orden de compra del cliente","Otro"], oc:["Confirmación del proveedor","Factura del proveedor","Otro"] };
function bloqueAdjuntos(tipo, d){
  const adj=d.adjuntos||[], tipos=ADJ_TIPOS[tipo];
  const leer = tipo==="rem" ? "Leer remisión con Claude" : tipo==="oc" ? "Leer documento con Claude" : "Leer orden de compra con Claude";
  const pend=S.lectura;
  return `<section class="card"><div class="card-h"><h2>${tipo==="oc"?"Documentos del proveedor":tipo==="rem"?"Remisión y soportes":"Orden de compra del cliente"}</h2>
      <span class="hint spacer">${tipo==="rem"?"Lee una remisión o pedido y carga productos y cantidades":"Lee el pedido del cliente y carga los productos con sus precios"}</span></div>
    <div class="card-b stack">
      ${adj.length?`<div class="tablewrap"><table><tbody>${adj.map((a,i)=>`<tr><td>${esc(a.tipo)}</td><td><a href="/_blob/${esc(a.id)}" target="_blank" rel="noopener">${esc(a.nombre)}</a><div class="hint">${fmtN(n0(a.size)/1024)} KB · ${fecha(a.cargado)}</div></td>
        <td>${S.assets?`<button class="btn btn-x" data-adjq="${i}" aria-label="Quitar archivo">×</button>`:""}</td></tr>`).join("")}</tbody></table></div>`:""}
      <div class="g3">
        <label class="f"><span>Tipo</span><select id="adj-tipo">${tipos.map(t=>`<option>${t}</option>`).join("")}</select></label>
        <label class="f span2"><span>Archivo (PDF, JPG o PNG)</span><input type="file" id="adj-file" accept="application/pdf,image/jpeg,image/png"></label></div>
      <div class="row">
        ${S.assets?`<button class="btn btn-sm" id="adj-up" ${S.subiendo?"disabled":""}>${S.subiendo?"Subiendo…":"Adjuntar al documento"}</button>`:""}
        ${S.sample?`<button class="btn btn-sm btn-primary" id="adj-leer" ${S.iaBusy?"disabled":""}>${S.iaBusy==="adj"?"Leyendo…":leer}</button>`:`<span class="hint">La lectura con Claude no está disponible en esta vista.</span>`}
        <span class="hint">${S.assets?"Si no eliges archivo, se lee el último adjunto.":"Solo quien puede editar el sistema guarda archivos; la lectura funciona igual."}</span></div>
      ${pend?`<div class="notice n-info stack" style="gap:8px"><span>Claude encontró ${pend.items.length} producto(s)${pend.numero?` en el documento ${esc(pend.numero)}`:""}. El documento ya tiene productos: ¿qué hago con los leídos?</span>
        <div class="row"><button class="btn btn-sm btn-primary" id="lec-rep">Reemplazar productos</button><button class="btn btn-sm" id="lec-add">Agregarlos</button><button class="btn btn-sm" id="lec-no">Descartar</button></div></div>`:""}
    </div></section>`;
}
function cablearAdjuntos(tipo, d){
  const up=$("#adj-up"); if(up) up.onclick = async () => {
    const f=$("#adj-file")?.files?.[0]; if(!f){ toast("Elige el archivo."); return; }
    S.subiendo=true; pintar();
    try{ const meta=await subirArchivo(f); meta.tipo=$("#adj-tipo").value; d.adjuntos=[...(d.adjuntos||[]), meta];
      if(!d._nuevo) await guardar(TIPOS[tipo].col, d.id, limpiar(d)); toast(d._nuevo?"Archivo adjuntado. Guarda el documento para conservarlo.":"Archivo adjuntado."); }
    catch(e){ toast(msgSubida(e)); }
    S.subiendo=false; pintar();
  };
  $$("[data-adjq]").forEach(b => b.onclick = async () => {
    const a=d.adjuntos[+b.dataset.adjq]; try{ await S.assets.delete(a.id); }catch(_){}
    d.adjuntos.splice(+b.dataset.adjq,1); if(!d._nuevo){ try{ await guardar(TIPOS[tipo].col, d.id, limpiar(d)); }catch(e){ toast(errMsg(e)); } } pintar();
  });
  const le=$("#adj-leer"); if(le) le.onclick = () => leerDocumentoComercial(tipo, d);
  const rp=$("#lec-rep"); if(rp) rp.onclick = () => { d.items=[]; aplicarLectura(tipo,d,S.lectura); S.lectura=null; pintar(); };
  const ad=$("#lec-add"); if(ad) ad.onclick = () => { aplicarLectura(tipo,d,S.lectura); S.lectura=null; pintar(); };
  const no=$("#lec-no"); if(no) no.onclick = () => { S.lectura=null; pintar(); };
}
async function leerDocumentoComercial(tipo, d){
  let fuente=null; const f=$("#adj-file")?.files?.[0];
  if(f) fuente={ buf:await f.arrayBuffer(), mime:f.type||(/\.pdf$/i.test(f.name)?"application/pdf":"image/jpeg"), nombre:f.name };
  else { const a=(d.adjuntos||[]).slice(-1)[0]; if(a) fuente={ id:a.id, mime:a.mime, nombre:a.nombre }; }
  if(!fuente){ toast("Elige el archivo que quieres leer."); return; }
  S.iaBusy="adj"; pintar();
  const cat = productosOrdenados().filter(p=>p.activo!==false).map(p=>`${p.id} | ${p.categoria} | ${p.presentacion}`).join("\n");
  const ex = exclusivosDe(d.clienteId).map(x=>`x:${x.id} | ${x.descripcion} | ${x.presentacion}`).join("\n");
  const que = tipo==="rem" ? "una remisión o soporte de entrega" : tipo==="oc" ? "un documento de un proveedor" : "una orden de compra de un cliente";
  try{
    const out = await leerArchivosClaude([fuente], `Eres asistente comercial de Montlac Cap (distribuidor de productos químicos GMI para construcción en Colombia). El archivo es ${que}. Devuelve SOLO un JSON:
{"numero":"número del documento","fecha":"AAAA-MM-DD","razonSocial":"empresa que emite o compra","nit":"","direccionEntrega":"","observaciones":"",
 "items":[{"productoId":"id del catálogo o null","descripcion":"texto del documento","presentacion":"","cantidad":0,"precioUnitario":0}]}
Para cada línea, busca el producto equivalente en este catálogo y pon su id en productoId (o null si no hay uno claro). Formato del catálogo: id | categoría | presentación.
${cat}${ex?`\nProductos exclusivos del cliente:\n${ex}`:""}
precioUnitario es el precio antes de IVA si aparece, si no null. No inventes líneas ni cantidades.`);
    const items = Array.isArray(out?.items) ? out.items.filter(i=>n0(i.cantidad)>0) : [];
    const lect = { numero:out?.numero||"", fecha:out?.fecha||"", nit:out?.nit||"", razonSocial:out?.razonSocial||"", direccionEntrega:out?.direccionEntrega||"", observaciones:out?.observaciones||"", items };
    if(!items.length) toast("Claude no encontró productos en el documento.");
    else if(d.items.length){ S.lectura=lect; }
    else { aplicarLectura(tipo,d,lect); }
  }catch(e){ toast(msgClaude(e)); }
  S.iaBusy=null; pintar();
}
function aplicarLectura(tipo, d, L){
  if(!d.clienteId && L.nit && tipo!=="oc"){
    const k=String(L.nit).replace(/\D/g,"").slice(0,9);
    const c=S.clientes.find(x=>String(x.nit||"").replace(/\D/g,"").slice(0,9)===k && k);
    if(c){ Object.assign(d, snapCliente(c)); toast(`Cliente identificado: ${c.nombre}.`); }
    else if(!d.cliente?.nombre){ d.cliente.nombre=L.razonSocial||""; d.cliente.nit=L.nit||""; }
  }
  let sinMatch=0;
  L.items.forEach(li => {
    const id=String(li.productoId||"");
    if(id.startsWith("x:")){ const x=exclusivosDe(d.clienteId).find(e=>"x:"+e.id===id); if(x){ const it=itemExclusivo(x); it.cantidad=n0(li.cantidad); d.items.push(it); return; } }
    const p=S.productos.find(x=>x.id===id);
    if(p){ const it=itemDesde(p,tipo,d.clienteId); it.cantidad=n0(li.cantidad);
      if(tipo!=="rem" && n0(li.precioUnitario) && Math.round(n0(li.precioUnitario))!==Math.round(it.precio)) it.precioOC=Math.round(n0(li.precioUnitario));
      d.items.push(it); }
    else { sinMatch++; d.items.push({ productoId:"", descripcion:li.descripcion||"", presentacion:li.presentacion||"", cantidad:n0(li.cantidad), precio:tipo==="rem"?0:n0(li.precioUnitario), desc:0 }); }
  });
  if(tipo==="ven" && L.numero) d.ordenCliente=L.numero;
  if(tipo==="cot" && L.numero) d.observaciones=[d.observaciones, `Orden de compra del cliente: ${L.numero}`].filter(Boolean).join("\n");
  if(tipo==="rem" && L.direccionEntrega && !d.direccionEntrega) d.direccionEntrega=L.direccionEntrega;
  if(L.observaciones) d.observaciones=[d.observaciones, L.observaciones].filter(Boolean).join("\n");
  toast(`Se cargaron ${L.items.length} línea(s)${sinMatch?`; ${sinMatch} sin producto equivalente (revisa el precio)`:""}. Revisa y presiona Guardar.`);
}

