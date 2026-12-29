/* --------------------------------------------------------------- vista */
function vistaCredito(){
  if(S.cred) return vistaEstudio();
  const q=norm(S.f.q);
  let cs=[...S.clientes].sort((a,b)=>String(a.nombre).localeCompare(b.nombre));
  if(q) cs=cs.filter(c=>norm(c.nombre+" "+c.nit).includes(q));
  if(S.f.estado) cs=cs.filter(c=>(estudioDe(c.id)?.decision?.estado||"Sin estudio")===S.f.estado);
  const aprob=S.clientes.filter(c=>estudioDe(c.id)?.decision?.estado==="Aprobado");
  const cupoT=aprob.reduce((s,c)=>s+n0(estudioDe(c.id).decision.cupo),0);
  const usado=aprob.reduce((s,c)=>s+moraInterna(c.id).saldo,0);
  return `
  <div class="pagehead"><div><h1>Estudio de crédito</h1><p>Opcional: un cliente puede comprar de contado sin estudio. Para venderle a crédito, adjunta RUT, Cámara de Comercio y estados financieros, y el sistema sugiere cupo y plazo (máximo ${PLAZO_MAX} días).</p></div></div>
  <div class="kpis" style="margin-bottom:14px">
    <div class="kpi"><div class="l">Clientes con crédito</div><div class="v">${aprob.length}</div><div class="s">de ${S.clientes.length} clientes</div></div>
    <div class="kpi"><div class="l">Cupo aprobado total</div><div class="v">${fmt$(cupoT)}</div></div>
    <div class="kpi"><div class="l">Cupo utilizado</div><div class="v">${fmt$(usado)}</div><div class="s">${cupoT?Math.round(usado/cupoT*100):0}% del aprobado</div></div>
    <div class="kpi"><div class="l">En estudio</div><div class="v">${S.estudios.filter(e=>e.decision?.estado==="En estudio").length}</div></div>
  </div>
  <section class="card">
    <div class="card-b" style="padding-bottom:0"><div class="toolbar">
      <input type="search" id="f-q" placeholder="Buscar cliente o NIT…" value="${esc(S.f.q)}">
      <select id="f-estado"><option value="">Todos los estados</option>${ESTADOS_CRED.map(e=>`<option ${S.f.estado===e?"selected":""}>${e}</option>`).join("")}</select>
      <span class="hint spacer">Selecciona un cliente para abrir o iniciar su estudio</span></div></div>
    ${!S.clientes.length?`<div class="empty"><b>Aún no hay clientes</b>Regístralos en la pestaña Clientes y vuelve aquí para estudiar su crédito.</div>`:`
    <div class="tablewrap"><table><thead><tr><th>Cliente</th><th>Documentos</th><th class="r">Puntaje</th><th>Calificación</th><th class="r">Cupo aprobado</th><th class="r">Plazo</th><th class="r">Utilizado</th><th>Estado</th></tr></thead><tbody>
    ${cs.map(c=>{ const e=estudioDe(c.id); const an=e?analizar(e,c.id):null; const dec=e?.decision||{}; const tipos=new Set((e?.docs||[]).map(d=>d.tipo)); const m=moraInterna(c.id);
      return `<tr class="click" data-cred="${esc(c.id)}"><td><b>${esc(c.nombre)}</b><div class="hint">${esc(c.nit?"NIT "+c.nit:"")}</div></td>
        <td>${["RUT","Cámara de Comercio","Estados financieros año actual"].map((t,i)=>`<span class="pill ${tipos.has(t)?"p-ok":"p-mute"}" title="${t}">${["RUT","Cámara","EEFF"][i]}</span>`).join(" ")}</td>
        <td class="r num">${an?.completo?an.score:"—"}</td><td>${an?.completo?`<span class="pill ${CAT_CLS[an.cat]}">${an.cat} · ${CAT_TXT[an.cat]}</span>`:"—"}</td>
        <td class="r num">${dec.estado==="Aprobado"?fmt$(dec.cupo):"—"}</td><td class="r num">${dec.estado==="Aprobado"?dec.plazo+" d":"—"}</td>
        <td class="r num">${dec.estado==="Aprobado"&&n0(dec.cupo)?`${Math.round(m.saldo/n0(dec.cupo)*100)}%`:m.saldo?fmt$(m.saldo):"—"}</td>
        <td>${pillCred(dec.estado)}${e?.decision?.revision&&e.decision.revision<hoy()?` <span class="pill p-warn">Revisión vencida</span>`:""}</td></tr>`; }).join("")}
    </tbody></table></div>`}
  </section>
  <section class="card" style="margin-top:16px"><div class="card-h"><h2>Parámetros del cupo</h2><span class="hint spacer">Se editan en la pestaña Empresa</span></div><div class="card-b">
    <p class="hint" style="margin:0">El cupo base es el menor entre el ${credCfg().pctPat}% del patrimonio, el ${credCfg().pctCT}% del capital de trabajo y el ${credCfg().pctIng}% de las ventas de un mes.
    Se multiplica según la calificación: A (puntaje ≥ 75) 100% y ${PLAZO_MAX} días · B (≥ 60) 70% y 30 días · C (≥ 45) 40% y 15 días · D: solo contado.
    ${credCfg().tope?`Tope máximo por cliente: ${fmt$(credCfg().tope)}.`:""} La mora interna resta puntos: más de 60 días −20, más de 30 días −10, cualquier mora −4.</p></div></section>`;
}

function vistaEstudio(){
  const est=S.cred, c=S.clientes.find(x=>x.id===est.clienteId)||{}, an=analizar(est,est.clienteId), dec=est.decision;
  const tipos=new Set(est.docs.map(d=>d.tipo));
  const eeffCol = (k,lab) => `<div class="stack" style="gap:8px"><span class="eyebrow">${lab}</span>
      <label class="f"><span>Año</span><input type="number" id="ef-${k}-anio" data-ef="${k}" data-k="anio" value="${esc(est.eeff[k].anio??"")}"></label>
      ${CAMPOS_EEFF.map(([f,l])=>`<label class="f"><span>${l}</span><input type="number" id="ef-${k}-${f}" data-ef="${k}" data-k="${f}" value="${est.eeff[k][f]??""}" placeholder="0"><span class="hint num" id="efh-${k}-${f}">${est.eeff[k][f]?fmt$(est.eeff[k][f]):""}</span></label>`).join("")}</div>`;
  return `
  <div class="pagehead">
    <button class="btn btn-sm" id="cr-volver">← Clientes</button>
    <div><span class="eyebrow">Estudio de crédito</span><h1>${esc(c.nombre||"Cliente")}</h1></div>
    <div class="spacer row">${!est._nuevo?`<button class="btn" id="cr-pdf">Informe PDF</button>`:""}<button class="btn btn-primary" id="cr-guardar">Guardar estudio</button></div>
  </div>
  <div class="stack">
    <div class="split">
      <section class="card"><div class="card-h"><h2>Documentos</h2>
          <span class="spacer row" style="gap:6px">${["RUT","Cámara de Comercio","Estados financieros año actual"].map((t,i)=>`<span class="pill ${tipos.has(t)?"p-ok":"p-mute"}"><i></i>${["RUT","Cámara","EEFF"][i]}</span>`).join("")}</span></div>
        <div class="card-b stack">
          ${est.docs.length?`<div class="tablewrap"><table><thead><tr><th>Tipo</th><th>Archivo</th><th>Fecha doc.</th><th></th></tr></thead><tbody>
            ${est.docs.map((d,i)=>`<tr><td>${esc(d.tipo)}</td><td><a href="/_blob/${esc(d.id)}" target="_blank" rel="noopener">${esc(d.nombre)}</a><div class="hint">${fmtN(d.size/1024)} KB · cargado ${fecha(d.cargado)}</div></td>
              <td>${d.fechaDoc?fecha(d.fechaDoc):"—"}</td><td>${S.assets?`<button class="btn btn-x" data-qdoc="${i}" aria-label="Quitar documento">×</button>`:""}</td></tr>`).join("")}</tbody></table></div>`
            :`<div class="empty" style="padding:18px">Aún no hay documentos adjuntos.</div>`}
          ${S.confirmar?.startsWith?.("doc:")?`<div class="confirm">¿Quitar «${esc(est.docs[+S.confirmar.slice(4)]?.nombre)}»? El archivo se elimina. <button class="btn btn-sm btn-danger" id="qd-si">Quitar</button><button class="btn btn-sm" id="qd-no">Cancelar</button></div>`:""}
          ${S.assets?`<div class="g3">
            <label class="f"><span>Tipo de documento</span><select id="up-tipo">${TIPOS_DOC.map(t=>`<option ${!tipos.has(t)&&t===TIPOS_DOC.find(x=>!tipos.has(x))?"selected":""}>${t}</option>`).join("")}</select></label>
            <label class="f"><span>Fecha del documento</span><input type="date" id="up-fecha"></label>
            <label class="f"><span>Archivo (PDF o imagen)</span><input type="file" id="up-file" accept="application/pdf,image/jpeg,image/png"></label></div>
            <div class="row"><button class="btn btn-lime btn-sm" id="up-go" ${S.subiendo?"disabled":""}>${S.subiendo?"Subiendo…":"Adjuntar documento"}</button><span class="hint">Máximo 20 MB por archivo.</span></div>`
            :`<div class="notice n-info">Solo las personas con permiso de edición del sistema pueden adjuntar o quitar documentos.</div>`}
          ${S.sample&&est.docs.length?`<div class="row"><button class="btn btn-primary btn-sm" id="ia-leer" ${S.iaBusy?"disabled":""}>${S.iaBusy==="leer"?"Leyendo documentos…":"Leer documentos con Claude"}</button>
            <span class="hint">Completa RUT, Cámara y estados financieros a partir de los archivos. Revisa las cifras antes de guardar.</span></div>`:""}
          ${S.iaMsg?`<div class="notice ${S.iaMsg[0]}">${esc(S.iaMsg[1])}</div>`:""}
        </div></section>
      <section class="card"><div class="card-h"><h2>Resultado</h2><span class="spacer">${an.completo?`<span class="pill ${CAT_CLS[an.cat]}">Calificación ${an.cat} · ${CAT_TXT[an.cat]}</span>`:""}</span></div>
        <div class="card-b stack">
          <div class="kpis">
            <div class="kpi"><div class="l">Puntaje</div><div class="v">${an.completo?an.score:"—"}<span class="hint"> / 100</span></div><div class="s">${an.ajuste?`incluye ${an.ajuste} por mora`:"sin ajuste por mora"}</div></div>
            <div class="kpi"><div class="l">Cupo sugerido</div><div class="v">${fmt$(an.cupo)}</div><div class="s">${an.cat==="D"?"solo contado":`${Math.round(an.factor*100)}% del cupo base`}</div></div>
            <div class="kpi"><div class="l">Plazo sugerido</div><div class="v">${an.plazo?an.plazo+" días":"Contado"}</div><div class="s">máximo ${PLAZO_MAX} días</div></div>
          </div>
          ${an.topes.length?`<div class="tablewrap"><table><thead><tr><th>Tope del cupo base</th><th class="r">Valor</th></tr></thead><tbody>
            ${an.topes.map(t=>`<tr><td>${t[0]}${t[1]===an.base?` <span class="pill p-info">aplica</span>`:""}</td><td class="r num">${fmt$(t[1])}</td></tr>`).join("")}</tbody></table></div>`:""}
          ${an.alertas.map(([k,m])=>`<div class="notice ${k==="danger"?"n-danger":"n-warn"}">${esc(m)}</div>`).join("")}
          ${!an.alertas.length&&an.completo?`<div class="notice n-ok">Sin alertas en documentos ni en el comportamiento de pago.</div>`:""}
        </div></section>
    </div>

    <div class="split">
      <section class="card"><div class="card-h"><h2>RUT</h2></div><div class="card-b"><div class="g2">
        ${CAMPOS_RUT.map(([k,l,t])=>`<label class="f ${k==="razonSocial"||k==="responsabilidades"?"span2":""}"><span>${l}</span><input type="${t||"text"}" id="rut-${k}" data-rut="${k}" value="${esc(est.rut[k]??"")}"></label>`).join("")}
      </div></div></section>
      <section class="card"><div class="card-h"><h2>Cámara de Comercio</h2></div><div class="card-b"><div class="g2">
        ${CAMPOS_CAM.map(([k,l,t])=>`<label class="f ${k==="representanteLegal"?"span2":""}"><span>${l}</span><input type="${t||"text"}" id="cam-${k}" data-cam="${k}" value="${esc(est.camara[k]??"")}"></label>`).join("")}
      </div></div></section>
    </div>

    <section class="card"><div class="card-h"><h2>Estados financieros</h2><span class="hint spacer">Cifras en pesos colombianos completos (no en miles)</span></div>
      <div class="card-b"><div class="split">${eeffCol("act","Último año")}${eeffCol("ant","Año anterior (opcional)")}</div></div></section>

    <section class="card"><div class="card-h"><h2>Indicadores y puntaje</h2></div>
      <div class="tablewrap"><table><thead><tr><th>Indicador</th><th class="r">Resultado</th><th>Referencia</th><th class="r">Puntos</th></tr></thead><tbody>
      ${an.items.map(([l,v,max,p,ref])=>`<tr><td>${l}</td><td class="r num">${v}</td><td class="hint">${ref}</td><td class="r num">${p==null?"—":p} / ${max}</td></tr>`).join("")}
      <tr><td>Comportamiento de pago interno</td><td class="r num">${an.mora.mora?an.mora.mora+" días de mora":an.mora.ventas?"al día":"sin historial"}</td><td class="hint">ventas registradas: ${an.mora.ventas}</td><td class="r num">${an.ajuste||0}</td></tr>
      <tr><td><b>Capital de trabajo</b></td><td class="r num"><b>${an.r.capTrabajo==null?"—":fmt$(an.r.capTrabajo)}</b></td><td class="hint">activo corriente − pasivo corriente</td><td></td></tr>
      </tbody></table></div></section>

    <section class="card"><div class="card-h"><h2>Concepto</h2>
        ${S.sample&&an.completo?`<button class="btn btn-sm spacer" id="ia-concepto" ${S.iaBusy?"disabled":""}>${S.iaBusy==="concepto"?"Redactando…":"Redactar concepto con Claude"}</button>`:""}</div>
      <div class="card-b stack">
        ${est.ia?.concepto?`<div class="notice n-info" style="white-space:pre-wrap">${esc(est.ia.concepto)}</div><p class="hint" style="margin:0">Redactado por Claude el ${fecha(est.ia.fecha)} con las cifras del estudio. Es una ayuda, la decisión es de Montlac.</p>`
          :`<p class="hint" style="margin:0">${S.sample?"Cuando completes los estados financieros, Claude puede redactar fortalezas, riesgos y una recomendación.":"Escribe el concepto en el comentario de la decisión."}</p>`}
      </div></section>

    <section class="card"><div class="card-h"><h2>Decisión</h2><span class="spacer">${pillCred(dec.estado)}</span></div><div class="card-b stack">
      <div class="g4">
        <label class="f"><span>Estado</span><select id="dc-estado">${ESTADOS_CRED.map(e=>`<option ${dec.estado===e?"selected":""}>${e}</option>`).join("")}</select></label>
        <label class="f"><span>Cupo aprobado</span><input type="number" min="0" step="100000" id="dc-cupo" value="${esc(dec.cupo)}" ${dec.estado!=="Aprobado"?"disabled":""}></label>
        <label class="f"><span>Plazo (días, máx. ${PLAZO_MAX})</span><select id="dc-plazo" ${dec.estado!=="Aprobado"?"disabled":""}>${[15,30,45].map(p=>`<option value="${p}" ${n0(dec.plazo)===p?"selected":""}>${p} días</option>`).join("")}</select></label>
        <label class="f"><span>Próxima revisión</span><input type="date" id="dc-rev" value="${esc(dec.revision||sumarDias(hoy(),365))}"></label>
      </div>
      <div class="row"><button class="btn btn-sm" id="dc-sug" ${an.cat==="D"?"disabled":""}>Usar cupo y plazo sugeridos (${fmt$(an.cupo)} · ${an.plazo} días)</button></div>
      <label class="f"><span>Comentario</span><textarea id="dc-com">${esc(dec.comentario)}</textarea></label>
      <p class="hint" style="margin:0">Al guardar, el cupo y el plazo del cliente se actualizan y se usan en Ventas. Rechazado o Solo contado deja el cupo en cero.
      ${dec.fecha?` Última decisión: ${fecha(dec.fecha)}.`:""}</p>
    </div></section>
  </div>`;
}

