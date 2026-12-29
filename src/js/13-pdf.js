/* --------------------------------------------------------------- PDF */
const C_NAVY=[59,59,90], C_LIME=[84,238,35], C_CIAN=[3,255,255], C_INK=[37,37,61], C_MUTE=[106,107,130], C_SOFT=[242,244,247];
async function descargar(nombre, data){
  let dl=null; try{ dl = await window.claude?.use?.("downloads") ?? null; }catch(_){}
  if(!dl){ toast("La descarga no está disponible en esta vista."); return; }
  try{ await dl.save({ filename:nombre, data }); toast("Archivo listo."); }
  catch(e){ if(e?.code!=="cancelled" && e?.code!=="declined") toast("No se pudo descargar el archivo."); }
}
function fuentesPDF(d){
  try{
    d.addFileToVFS("Montserrat-ExtraBold.ttf", F_MONT_XB); d.addFont("Montserrat-ExtraBold.ttf","Montserrat","bold");
    d.addFileToVFS("Montserrat-SemiBold.ttf", F_MONT_SB);  d.addFont("Montserrat-SemiBold.ttf","Montserrat","normal");
    d.addFileToVFS("OpenSans-Regular.ttf", F_OPEN_R);      d.addFont("OpenSans-Regular.ttf","OpenSans","normal");
    d.addFileToVFS("OpenSans-SemiBold.ttf", F_OPEN_SB);    d.addFont("OpenSans-SemiBold.ttf","OpenSans","bold");
    return true;
  }catch(e){ console.warn("fuentes PDF", e); return false; }
}
let PDF_FUENTES = true;
function pdfBase(titulo, numero, fechaDoc){
  const { jsPDF } = window.jspdf || {}; if(!jsPDF){ toast("No se pudo cargar el generador de PDF."); return null; }
  const d=new jsPDF({ unit:"pt", format:"letter" }); const W=d.internal.pageSize.getWidth();
  PDF_FUENTES = fuentesPDF(d);
  const c=S.config;
  // Membrete: isologo horizontal en el margen superior izquierdo
  try{ d.addImage(MTL_H_COLOR_JPG,"JPEG",40,30,36*MTL_H_COLOR_JPG_R,36); }catch(_){}
  d.setFont(FT("OpenSans"),"normal"); d.setFontSize(8); d.setTextColor(...C_MUTE);
  [[c.empresa, c.actividad, "NIT "+(c.nit||"")].filter(Boolean).join(" · "), [c.direccion,c.ciudad].filter(Boolean).join(", "), [c.email,c.telefono,"www.montlac.com"].filter(Boolean).join(" · ")].filter(Boolean)
    .forEach((l,i)=>d.text(String(l), 40, 80+i*10));
  // caja título: azul medianoche con franja de degradado
  d.setFillColor(...C_NAVY); d.roundedRect(W-210,26,170,62,6,6,"F"); grad(d, W-210, 84, 170, 4);
  d.setTextColor(200,202,221); d.setFont(FT("Montserrat"),"normal"); d.setFontSize(7.5); d.setCharSpace(1.6); d.text(titulo.toUpperCase(), W-198, 44); d.setCharSpace(0);
  d.setFont(FT("Montserrat"),"bold"); d.setFontSize(16); d.setTextColor(255,255,255); d.text(numero, W-198, 64);
  d.setFont(FT("OpenSans"),"normal"); d.setFontSize(8.5); d.setTextColor(220,222,235); d.text("Fecha: "+fecha(fechaDoc), W-198, 78);
  grad(d, 40, 108, W-80, 2.5);
  return d;
}
const FT = f => PDF_FUENTES ? f : "helvetica";
/* Degradado Montlac: azul medianoche 0 % → cian luz 52 % → verde impulso 100 % */
function grad(d,x,y,w,h){ const n=48; for(let i=0;i<n;i++){ const t=i/(n-1); const [a,b,u] = t<0.52 ? [C_NAVY,C_CIAN,t/0.52] : [C_CIAN,C_LIME,(t-0.52)/0.48];
  d.setFillColor(...a.map((v,k)=>Math.round(v+(b[k]-v)*u))); d.rect(x+w*i/n,y,w/n+0.6,h,"F"); } }
function pdfPie(d){
  const W=d.internal.pageSize.getWidth(), H=d.internal.pageSize.getHeight(), np=d.getNumberOfPages(), c=S.config;
  for(let i=1;i<=np;i++){ d.setPage(i);
    grad(d,0,H-8,W,8);
    d.setDrawColor(221,224,232); d.setLineWidth(0.5); d.line(40,H-50,W-40,H-50);
    d.setFont(FT("OpenSans"),"normal"); d.setFontSize(8); d.setTextColor(...C_MUTE);
    d.text([c.email,"www.montlac.com",c.telefono].filter(Boolean).join("   ·   "), 40, H-34);
    d.text(`Página ${i} de ${np}`, W/2, H-22, {align:"center"});
    try{ d.addImage(GMI_WHITE_JPG,"JPEG",W-40-20*GMI_WHITE_R,H-44,20*GMI_WHITE_R,20); }catch(_){}
    d.setFont(FT("Montserrat"),"normal"); d.setFontSize(5.5); d.setCharSpace(1.2); d.text("UNA MARCA DE MONTLAC", W-40, H-18, {align:"right"}); d.setCharSpace(0);
  }
}
function bloquePDF(d, x, y, w, titulo, lineas){
  d.setFillColor(...C_SOFT); d.roundedRect(x,y,w,16+lineas.length*12+6,5,5,"F");
  d.setFont(FT("Montserrat"),"normal"); d.setFontSize(7); d.setCharSpace(1.2); d.setTextColor(...C_NAVY); d.text(titulo.toUpperCase(), x+10, y+13); d.setCharSpace(0);
  d.setFont(FT("OpenSans"),"normal"); d.setFontSize(9); d.setTextColor(...C_INK);
  lineas.forEach((l,i)=>{ const [k,v]=l; d.setTextColor(...C_MUTE); d.text(k, x+10, y+28+i*12); d.setTextColor(...C_INK);
    d.text(d.splitTextToSize(String(v||"—"), w-82)[0], x+72, y+28+i*12); });
  return y+16+lineas.length*12+6;
}
async function nombreAutor(id){
  if(!id||!S.user?.profiles) return "";
  try{ const ps=await S.user.profiles([id]); return ps?.[id]?.name || ""; }catch(_){ return ""; }
}
async function generarPDF(tipo, doc){ const r=await construirPDF(tipo,doc); if(r) await descargar(r.nombre, r.d.output("arraybuffer")); }
async function construirPDF(tipo, doc){
  const t=TIPOS[tipo]; const d=pdfBase(t.titulo, doc.numero, doc.fecha); if(!d) return;
  const W=d.internal.pageSize.getWidth(); const half=(W-80-12)/2; let y=122;
  const c=doc.cliente||{}, tr=doc.transporte||{}, pv=doc.proveedor||{};
  const izq = tipo==="oc"
    ? bloquePDF(d,40,y,half,"Proveedor",[["Nombre",pv.nombre],["NIT",pv.nit],["Contacto",pv.contacto],["Teléfono",pv.telefono],["Correo",pv.email]])
    : bloquePDF(d,40,y,half,"Cliente",[["Razón social",c.nombre],["NIT/CC",c.nit],["Contacto",[c.contacto,c.cargo].filter(Boolean).join(" · ")],["Teléfono",c.telefono],["Correo",c.email],["Dirección",[c.direccion,c.ciudad].filter(Boolean).join(", ")]]);
  let datos;
  if(tipo==="cot") datos=[["Validez",`${doc.validez} días (hasta ${fecha(sumarDias(doc.fecha,doc.validez))})`],["Estado",doc.estado],["Moneda","Pesos colombianos (COP)"]];
  if(tipo==="ven") datos=[["Forma pago",doc.formaPago+(doc.formaPago==="Crédito"?` ${doc.plazo} días`:"")],["Vence",fecha(doc.vence)],["Factura",doc.factura],["OC cliente",doc.ordenCliente]];
  if(tipo==="rem"){ const v=S.ventas.find(x=>x.id===doc.ventaId); datos=[["Venta",v?.numero],["Entregar en",doc.direccionEntrega||[c.direccion,c.ciudad].filter(Boolean).join(", ")],["Estado",doc.estado],["Guía",doc.guia]]; }
  if(tipo==="oc")  datos=[["Entrega",fecha(doc.entrega)],["Lugar",doc.lugarEntrega],["Condiciones",doc.condiciones],["Estado",doc.estado]];
  const der = bloquePDF(d,40+half+12,y,half,"Datos del documento",datos);
  y=Math.max(izq,der)+10;
  if(tipo==="rem" || ((tipo==="oc"||tipo==="cot") && (tr.empresa||tr.conductor))){
    y = bloquePDF(d,40,y,W-80,"Transportador",[["Empresa",[tr.empresa,tr.nit?"NIT "+tr.nit:""].filter(Boolean).join(" · ")],["Conductor",[tr.conductor,tr.cedula?"CC "+tr.cedula:"",tr.telefono].filter(Boolean).join(" · ")],["Vehículo",[tr.placa?"Placa "+tr.placa:"",tr.vehiculo].filter(Boolean).join(" · ")]])+10;
  }
  const conPrecio = tipo!=="rem";
  const head = conPrecio ? [["#","Producto","Presentación","Cant.","Precio unit.","Desc.","Total"]] : [["#","Producto","Presentación","Rend. m²","Cantidad"]];
  const rec = tipo==="rem" ? doc.recepcion : null;
  if(rec) head[0].push("Recibido");
  const body = doc.items.map((it,i)=> conPrecio
    ? [i+1, it.descripcion, it.presentacion, fmtQ(it.cantidad), fmt$(it.precio), it.desc?fmtN(it.desc,1)+"%":"—", fmt$(n0(it.cantidad)*n0(it.precio)*(1-n0(it.desc)/100))]
    : [i+1, it.descripcion, it.presentacion, it.rendimiento||"—", fmtQ(it.cantidad), ...(rec?[(()=>{ const x=rec.items?.find(r=>r.i===i); return x?fmtN(x.recibida)+(x.novedad?" · "+x.novedad:""):"—"; })()]:[])]);
  d.autoTable({ startY:y, head, body, margin:{left:40,right:40,bottom:60}, theme:"plain",
    styles:{ font:FT("OpenSans"), fontSize:8.8, cellPadding:5, textColor:C_INK, lineColor:[226,226,236], lineWidth:{bottom:0.6} },
    headStyles:{ font:FT("Montserrat"), fillColor:C_NAVY, textColor:[255,255,255], fontStyle:"bold", fontSize:8 },
    columnStyles: conPrecio ? {0:{cellWidth:22},3:{halign:"right"},4:{halign:"right"},5:{halign:"right"},6:{halign:"right",fontStyle:"bold"}} : {0:{cellWidth:22},3:{halign:"right"},4:{halign:"right",fontStyle:"bold"},5:{halign:"right",fontStyle:"bold"}} });
  y=d.lastAutoTable.finalY+14;
  const H=d.internal.pageSize.getHeight();
  const nuevaSi = need => { if(y+need>H-70){ d.addPage(); y=50; } };
  if(conPrecio){
    const tt=totales(doc); const rows=[["Subtotal",fmt$(tt.bruto)]]; if(tt.desc) rows.push(["Descuento","- "+fmt$(tt.desc)]);
    rows.push(["Base gravable",fmt$(tt.base)],[`IVA ${fmtN(tt.ivaPct)}%`,fmt$(tt.iva)]);
    nuevaSi(rows.length*14+30);
    rows.forEach(([k,v])=>{ d.setFontSize(9); d.setTextColor(...C_MUTE); d.text(k,W-220,y); d.setTextColor(...C_INK); d.text(v,W-40,y,{align:"right"}); y+=14; });
    d.setFillColor(...C_NAVY); d.roundedRect(W-230,y-8,190,24,4,4,"F"); d.setTextColor(255,255,255); d.setFont(FT("OpenSans"),"bold"); d.setFontSize(11);
    d.setFont(FT("Montserrat"),"bold"); d.text("TOTAL",W-220,y+8); d.setTextColor(...C_LIME); d.text(fmt$(tt.total),W-48,y+8,{align:"right"}); y+=34;
    if(tipo==="ven" && doc.formaPago==="Crédito" && (doc.abonos||[]).length){ d.setFont(FT("OpenSans"),"normal"); d.setFontSize(9); d.setTextColor(...C_INK);
      d.text(`Abonado: ${fmt$(pagado(doc))}   ·   Saldo: ${fmt$(saldo(doc))}`, W-40, y, {align:"right"}); y+=16; }
  } else {
    d.setFont(FT("OpenSans"),"bold"); d.setFontSize(9.5); d.setTextColor(...C_INK);
    d.text(`Total unidades: ${fmtN(doc.items.reduce((s,i)=>s+n0(i.cantidad),0))}`, W-40, y, {align:"right"}); y+=18;
  }
  d.setFont(FT("OpenSans"),"normal"); d.setFontSize(8.5); d.setTextColor(...C_INK);
  const notas=[]; if(doc.observaciones) notas.push("Observaciones: "+doc.observaciones);
  if(tipo==="cot"){ notas.push(S.config.terminos); if(doc.items.some(it=>/EP\b|EPOXY/i.test(it.descripcion||""))) notas.push(S.config.notaEpoxicos); }
  notas.filter(Boolean).forEach(n=>{ const ls=d.splitTextToSize(n, W-80); nuevaSi(ls.length*11+6); d.text(ls,40,y); y+=ls.length*11+6; });
  const autor = await nombreAutor(doc.autorId);
  if(tipo==="rem"){
    nuevaSi(rec?150:110); y+= rec?70:36; const col=(W-80-40)/3;
    if(rec?.firma){ try{ d.addImage(rec.firma,"PNG",40+2*(col+20),y-62,Math.min(col,180),60,"firma","FAST"); }catch(_){} }
    [["Despachado por", autor],["Transportador", [tr.conductor, tr.cedula?"CC "+tr.cedula:""].filter(Boolean).join(" · ")],["Recibido por", rec?`${rec.nombre} · CC ${rec.cc}`:[doc.recibidoPor, doc.recibidoCc?"CC "+doc.recibidoCc:""].filter(Boolean).join(" · ")]].forEach(([l,v],i)=>{
      const x=40+i*(col+20); d.setDrawColor(...C_NAVY); d.setLineWidth(0.8); d.line(x,y,x+col,y);
      d.setFont(FT("OpenSans"),"bold"); d.setFontSize(8.5); d.setTextColor(...C_INK); d.text(l,x,y+12);
      d.setFont(FT("OpenSans"),"normal"); d.setTextColor(...C_MUTE); d.text(v||"Nombre, C.C. y fecha",x,y+24); });
    y+=40; d.setFontSize(8); d.setTextColor(...C_MUTE);
    if(rec){ d.setFont(FT("OpenSans"),"normal"); d.setFontSize(8); d.setTextColor(...C_MUTE); d.text(fechaHora(rec.fechaHora)+(rec.cargo?" · "+rec.cargo:""), 40+2*(col+20), y-4); y+=4; }
    d.text(d.splitTextToSize("Declaro haber recibido la mercancía relacionada en esta remisión en las cantidades y condiciones descritas.", W-80), 40, y);
    if(rec){ y+=14; d.setFontSize(8.2); d.setTextColor(...C_INK);
      const ls=d.splitTextToSize(`Firma electrónica registrada el ${fechaHora(rec.fechaHora)}${rec.observaciones?" · Observaciones: "+rec.observaciones:""} · Código de verificación: ${String(rec.hash||"").slice(0,16).toUpperCase()} (SHA-256 completo: ${rec.hash}).`, W-80);
      nuevaSi(ls.length*10+4); d.text(ls,40,y); y+=ls.length*10; }
  } else if(autor){ nuevaSi(30); y+=8; d.setFontSize(9); d.setTextColor(...C_MUTE); d.text("Elaborado por: ", 40, y); d.setTextColor(...C_INK); d.text(autor, 108, y); }
  pdfPie(d);
  const cli = (doc.cliente?.nombre || doc.proveedor?.nombre || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w\s-]/g,"").trim().replace(/\s+/g,"_").slice(0,30);
  return { d, nombre:`${doc.numero}${tipo==="rem"&&doc.recepcion?.firma?"_recibida":""}${cli?"_"+cli:""}.pdf` };
}
async function pdfLista(){
  const mf=S.f.marca||"";
  const d=pdfBase("Lista de precios", mf||String(new Date().getFullYear()), hoy()); if(!d) return;
  const W=d.internal.pageSize.getWidth();
  d.setFont(FT("OpenSans"),"normal"); d.setFontSize(9); d.setTextColor(...C_MUTE);
  d.text(`Precios en pesos colombianos antes de IVA${mf?` · ${mf}`:" · GMI, Montlac y GOMOCOL"}.`, 40, 126);
  const ps=productosOrdenados().filter(p=>p.activo!==false && (!mf||marcaDe(p)===mf));
  const body=[];
  [...new Set(ps.map(p=>p.categoria))].forEach(c=>{ const f=marcaDeCat(c)==="GMI"?familiaDe(c):null, ln=lineaDe(c);
    body.push([{content:`${c}   ·   ${marcaDeCat(c)}${f?` ${f.nombre} ${f.sub}`:""}${ln?`   —   ${ln}`:""}`,colSpan:5,styles:{fillColor:C_SOFT,font:FT("Montserrat"),fontStyle:"bold",textColor:C_NAVY}}]);
    ps.filter(p=>p.categoria===c).forEach(p=>body.push([p.presentacion, n0(p.unidadesEmpaque)?`${fmtN(p.unidadesEmpaque)} und`:"—", p.rendimiento||"—", fmt$(p.precio), n0(p.precioCredito)?fmt$(p.precioCredito):"—"])); });
  d.autoTable({ startY:136, head:[["Presentación","Empaque","Rendimiento m²","Precio contado","Precio crédito"]], body, margin:{left:40,right:40,bottom:60}, theme:"plain",
    styles:{ font:FT("OpenSans"), fontSize:8.8, cellPadding:4.5, textColor:C_INK, lineColor:[226,226,236], lineWidth:{bottom:0.6} },
    headStyles:{ font:FT("Montserrat"), fillColor:C_NAVY, textColor:[255,255,255], fontStyle:"bold" }, columnStyles:{1:{halign:"right"},2:{halign:"right"},3:{halign:"right",fontStyle:"bold"},4:{halign:"right"}} });
  let y=d.lastAutoTable.finalY+16; d.setFontSize(8.5); d.setTextColor(...C_INK);
  d.text(d.splitTextToSize([S.config.notaEpoxicos, "Precios sujetos a cambio sin previo aviso."].filter(Boolean).join(" "),W-80),40,y);
  pdfPie(d); await descargar(`Lista_precios${mf?"_"+mf:""}_${hoy()}.pdf`, d.output("arraybuffer"));
}


