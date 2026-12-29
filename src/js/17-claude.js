/* --------------------------------------------------------------- Claude */
async function textoYImagenesDe(doc, maxImgs){
  const res = await fetch("/_blob/"+doc.id); if(!res.ok) throw new Error("fetch "+res.status);
  const buf = await res.arrayBuffer(); const imgs=[]; let texto="";
  if(doc.mime==="application/pdf" && window.pdfjsLib){
    const pdf = await pdfjsLib.getDocument({ data:new Uint8Array(buf), isEvalSupported:false }).promise;
    const n = Math.min(pdf.numPages, 8);
    for(let p=1;p<=n;p++){ const pg=await pdf.getPage(p); const tc=await pg.getTextContent(); texto += `\n[página ${p}]\n` + tc.items.map(i=>i.str).join(" "); }
    if(texto.replace(/\[página \d+\]|\s/g,"").length < 150 && maxImgs>0){   // PDF escaneado: se envían las páginas como imagen
      for(let p=1;p<=Math.min(pdf.numPages,maxImgs);p++){
        const pg=await pdf.getPage(p), vp=pg.getViewport({ scale:1.6 }), cv=document.createElement("canvas");
        cv.width=vp.width; cv.height=vp.height; await pg.render({ canvasContext:cv.getContext("2d"), viewport:vp }).promise;
        imgs.push(await new Promise(r=>cv.toBlob(r,"image/jpeg",0.85)));
      }
    }
  } else if(doc.mime.startsWith("image/") && maxImgs>0){
    imgs.push(new Blob([buf], { type:doc.mime }));
  }
  return { texto:texto.slice(0,14000), imgs };
}
async function leerConClaude(){
  const est=S.cred; S.iaBusy="leer"; S.iaMsg=["n-info","Leyendo los documentos adjuntos…"]; pintar();
  try{
    const lim = await S.sample.limits().catch(()=>null);
    let cupoImg = lim?.images ? lim.images.maxCount : 0;
    const partes=[], imagenes=[], omitidos=[];
    for(const d of est.docs){
      const { texto, imgs } = await textoYImagenesDe(d, Math.min(cupoImg,3));
      imgs.forEach(b=>{ if(cupoImg>0 && (!lim.images.maxInputBytes || b.size<=lim.images.maxInputBytes)){ imagenes.push(b); cupoImg--; } });
      if(texto.trim().length>150) partes.push(`### Documento: ${d.tipo} (${d.nombre})\n${texto}`);
      else if(imgs.length) partes.push(`### Documento: ${d.tipo} (${d.nombre}) — escaneado, va como imagen ${imagenes.length}`);
      else omitidos.push(d.nombre);
    }
    if(!partes.length){ S.iaBusy=null; S.iaMsg=["n-warn","No se pudo leer texto de los documentos. Si son escaneos, digita los datos a mano."]; pintar(); return; }
    const anio=new Date().getFullYear();
    const prompt = `Eres analista de crédito en Colombia. Lee los documentos de un cliente (RUT de la DIAN, certificado de Cámara de Comercio y estados financieros) y devuelve SOLO un objeto JSON con esta forma exacta:
{"rut":{"nit":"","razonSocial":"","ciiu":"código y descripción","responsabilidades":"","direccion":"","ciudad":"","fechaDocumento":"AAAA-MM-DD"},
 "camara":{"tipoSociedad":"","representanteLegal":"","fechaMatricula":"AAAA-MM-DD","fechaRenovacion":"AAAA-MM-DD","estadoMatricula":"","fechaExpedicion":"AAAA-MM-DD"},
 "eeff":{"act":{"anio":0,"activoCorriente":0,"inventarios":0,"activoTotal":0,"pasivoCorriente":0,"pasivoTotal":0,"patrimonio":0,"ingresos":0,"utilidadNeta":0},
         "ant":{"anio":0,"activoCorriente":0,"inventarios":0,"activoTotal":0,"pasivoCorriente":0,"pasivoTotal":0,"patrimonio":0,"ingresos":0,"utilidadNeta":0}},
 "notas":["observaciones breves sobre lo que no se pudo leer o inconsistencias"]}
Reglas: "act" es el año más reciente y "ant" el anterior. Las cifras van en pesos colombianos COMPLETOS: si el estado financiero dice "en miles de pesos" multiplica por 1000; si dice "en millones" multiplica por 1.000.000. Usa null para lo que no aparezca; no inventes datos. "ingresos" son los ingresos operacionales o ventas netas. Fechas en formato AAAA-MM-DD. Año actual: ${anio}.

${partes.join("\n\n")}`;
    const out = await S.sample.json(prompt, { modelTier:"default", ...(imagenes.length?{ images:imagenes }:{}) });
    let llenos=0;
    const fill=(dst,src)=>{ for(const [k,v] of Object.entries(src||{})){ if(v===null||v===""||v===undefined) continue; if(typeof v==="number"&&v===0&&k!=="anio") continue; dst[k]=v; llenos++; } };
    fill(est.rut, out?.rut); fill(est.camara, out?.camara); fill(est.eeff.act, out?.eeff?.act); fill(est.eeff.ant, out?.eeff?.ant);
    ["act","ant"].forEach(k=>{ CAMPOS_EEFF.forEach(([f])=>{ if(est.eeff[k][f]!=null) est.eeff[k][f]=Number(est.eeff[k][f])||0; }); });
    est.ia = { ...(est.ia||{}), fecha:hoy(), notas:Array.isArray(out?.notas)?out.notas.slice(0,8):[] };
    S.iaMsg = ["n-ok", `Claude completó ${llenos} dato(s). Revisa las cifras y presiona Guardar estudio.${omitidos.length?` No se pudo leer: ${omitidos.join(", ")}.`:""}${est.ia.notas.length?" Notas: "+est.ia.notas.join(" · "):""}`];
  }catch(e){
    S.iaMsg = ["n-warn", ({ not_granted:"No se dio permiso para usar Claude en esta página.", rate_limited:"Claude está ocupado. Intenta de nuevo en un momento.", invalid_json:"Claude no devolvió datos legibles. Intenta de nuevo.", prompt_too_large:"Los documentos son demasiado largos para leerlos juntos.", images_unavailable:"Esta vista no puede enviar imágenes a Claude." })[e?.code] || "No se pudieron leer los documentos. Digita los datos a mano." ];
    if(e?.code==="not_granted") S.sample=null;
  }
  S.iaBusy=null; pintar();
}
async function conceptoClaude(){
  const est=S.cred, an=analizar(est,est.clienteId), c=S.clientes.find(x=>x.id===est.clienteId)||{};
  S.iaBusy="concepto"; pintar();
  const datos = { cliente:c.nombre, rut:est.rut, camara:est.camara, estadosFinancieros:est.eeff,
    indicadores:an.items.map(i=>({ indicador:i[0], valor:i[1], puntos:i[3], maximo:i[2] })), capitalTrabajo:an.r.capTrabajo,
    puntaje:an.score, calificacion:an.cat, cupoSugerido:an.cupo, plazoSugeridoDias:an.plazo, plazoMaximoPolitica:PLAZO_MAX,
    moraInterna:an.mora, alertas:an.alertas.map(a=>a[1]) };
  try{
    const { text } = await S.sample(`Eres analista de crédito de Montlac Cap, distribuidor de productos químicos para construcción en Colombia. Con estos datos de un cliente, redacta en español un concepto de crédito breve (máximo 170 palabras) en texto plano, sin markdown, con tres partes rotuladas: "Fortalezas:", "Riesgos:" y "Recomendación:". La política no permite plazos mayores a ${PLAZO_MAX} días. No inventes cifras distintas a las dadas.\n\n${JSON.stringify(datos)}`, { modelTier:"default", cache:false });
    est.ia = { ...(est.ia||{}), concepto:text.trim(), fecha:hoy() };
    toast("Concepto redactado. Guarda el estudio para conservarlo.");
  }catch(e){ toast(e?.code==="not_granted"?"No se dio permiso para usar Claude.":"No se pudo redactar el concepto."); if(e?.code==="not_granted") S.sample=null; }
  S.iaBusy=null; pintar();
}

