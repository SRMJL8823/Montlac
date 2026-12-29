/* --------------------------------------------------------------- informe PDF */
async function pdfEstudio(est){
  const c=S.clientes.find(x=>x.id===est.clienteId)||{}, an=analizar(est,est.clienteId), dec=est.decision;
  const d=pdfBase("Estudio de crédito", c.nit||"", hoy()); if(!d) return;
  const W=d.internal.pageSize.getWidth(), half=(W-80-12)/2; let y=122;
  const iz=bloquePDF(d,40,y,half,"Cliente",[["Razón social",c.nombre],["NIT",est.rut.nit||c.nit],["CIIU",est.rut.ciiu],["Rep. legal",est.camara.representanteLegal],["Matrícula",fecha(est.camara.fechaMatricula)],["Renovación",fecha(est.camara.fechaRenovacion)]]);
  const de=bloquePDF(d,40+half+12,y,half,"Resultado",[["Puntaje",an.completo?`${an.score} / 100`:"—"],["Calificación",an.completo?`${an.cat} · ${CAT_TXT[an.cat]}`:"—"],["Cupo sugerido",fmt$(an.cupo)],["Plazo sugerido",an.plazo?an.plazo+" días":"Contado"],["Decisión",dec.estado],["Aprobado",dec.estado==="Aprobado"?`${fmt$(dec.cupo)} a ${dec.plazo} días`:"—"]]);
  y=Math.max(iz,de)+12;
  const a=est.eeff.act, b=est.eeff.ant;
  d.autoTable({ startY:y, head:[["Estados financieros", String(a.anio||"Último año"), String(b.anio||"Año anterior")]],
    body:CAMPOS_EEFF.map(([k,l])=>[l, a[k]!=null?fmt$(a[k]):"—", b[k]!=null?fmt$(b[k]):"—"]), margin:{left:40,right:40,bottom:60}, theme:"plain",
    styles:{ font:FT("OpenSans"), fontSize:8.6, cellPadding:4, textColor:C_INK, lineColor:[226,226,236], lineWidth:{bottom:0.6} }, headStyles:{ font:FT("Montserrat"), fillColor:C_NAVY, textColor:[255,255,255], fontStyle:"bold" },
    columnStyles:{1:{halign:"right"},2:{halign:"right"}} });
  d.autoTable({ startY:d.lastAutoTable.finalY+10, head:[["Indicador","Resultado","Referencia","Puntos"]],
    body:[...an.items.map(i=>[i[0],i[1],i[4],`${i[3]==null?"—":i[3]} / ${i[2]}`]), ["Comportamiento de pago interno", an.mora.mora?an.mora.mora+" días de mora":"al día", "", String(an.ajuste||0)], ["Capital de trabajo", an.r.capTrabajo==null?"—":fmt$(an.r.capTrabajo), "", ""]],
    margin:{left:40,right:40,bottom:60}, theme:"plain", styles:{ font:FT("OpenSans"), fontSize:8.6, cellPadding:4, textColor:C_INK, lineColor:[226,226,236], lineWidth:{bottom:0.6} },
    headStyles:{ font:FT("Montserrat"), fillColor:C_NAVY, textColor:[255,255,255], fontStyle:"bold" }, columnStyles:{1:{halign:"right"},3:{halign:"right"}} });
  y=d.lastAutoTable.finalY+14; const H=d.internal.pageSize.getHeight();
  const txt=(t,bold)=>{ d.setFont(FT("OpenSans"),bold?"bold":"normal"); d.setFontSize(8.8); d.setTextColor(...C_INK); const ls=d.splitTextToSize(t,W-80); if(y+ls.length*11>H-70){ d.addPage(); y=50; } d.text(ls,40,y); y+=ls.length*11+5; };
  if(an.alertas.length){ txt("Alertas",true); an.alertas.forEach(x=>txt("• "+x[1])); }
  if(est.ia?.concepto){ txt("Concepto",true); txt(est.ia.concepto); }
  if(dec.comentario){ txt("Comentario de la decisión",true); txt(dec.comentario); }
  txt(`Documentos: ${est.docs.map(x=>`${x.tipo} (${x.nombre})`).join("; ")||"ninguno"}.`);
  txt(`Plazo máximo de financiación según política: ${PLAZO_MAX} días.${dec.revision?` Próxima revisión: ${fecha(dec.revision)}.`:""}`);
  pdfPie(d);
  await descargar(`Estudio_credito_${(c.nombre||"cliente").replace(/[^\w\s-]/g,"").trim().replace(/\s+/g,"_").slice(0,30)}.pdf`, d.output("arraybuffer"));
}


