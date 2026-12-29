/* =====================================================================
   CRÉDITO · estudio de clientes (opcional)
   Documentos (RUT, Cámara de Comercio, estados financieros) en `assets`,
   estudio por cliente en `estudios/{clienteId}`.
   Plazo de financiación nunca mayor a 45 días.
   ===================================================================== */
const PLAZO_MAX = 45;
/* Familias de producto GMI (manual, sección 15): un color propio por producto */
const FAMILIAS = [
  { id:"ocean",  nombre:"OCEAN",  sub:"SEAL",    desc:"Sellador impermeabilizante",                 c1:"#54EE23", c2:"#3DB618" },
  { id:"latex",  nombre:"LATEX",  sub:"BONDING", desc:"Refuerzo en aplicaciones de albañilería",    c1:"#FF005A", c2:"#C70047", tx:"#FFFFFF" },
  { id:"mortar", nombre:"MORTAR", sub:"MASONRY", desc:"Impermeabilización basada en nanotecnología", c1:"#FEC170", c2:"#FA4A4F" },
  { id:"roket",  nombre:"ROKET",  sub:"ELASTIK", desc:"Sellador elastomérico",                      c1:"#D7FF01", c2:"#9ACC00" },
  { id:"stucco", nombre:"STUCCO", sub:"AGENT",   desc:"Mezcla de cemento & yeso",                   c1:"#FFFFFF", c2:"#E3E6EE" },
  { id:"gator",  nombre:"GATOR",  sub:"MASTIK",  desc:"Yeso en polvo",                              c1:"#03FFFF", c2:"#00B8C4" },
];
const FAM_DEF = { "GMLATEX":"latex", "GMMORTAR":"mortar", "ESTUCO INTERIOR":"stucco", "ESTUCO EXTERIOR":"stucco" };
function familiaDe(cat){ const m=S.config.familias||{}; const id = (cat in m) ? m[cat] : FAM_DEF[cat]; return FAMILIAS.find(f=>f.id===id) || null; }
function famChip(cat){ const f=familiaDe(cat); return f ? `<span class="fam"><i style="background:linear-gradient(135deg,${f.c1},${f.c2})"></i>${f.nombre} ${f.sub}</span>` : ""; }
const TIPOS_DOC = ["RUT","Cámara de Comercio","Estados financieros año actual","Estados financieros año anterior","Otro"];
const ESTADOS_CRED = ["Sin estudio","En estudio","Aprobado","Rechazado","Solo contado"];
const CAMPOS_EEFF = [
  ["activoCorriente","Activo corriente"],["inventarios","Inventarios"],["activoTotal","Activo total"],
  ["pasivoCorriente","Pasivo corriente"],["pasivoTotal","Pasivo total"],["patrimonio","Patrimonio"],
  ["ingresos","Ingresos operacionales"],["utilidadNeta","Utilidad neta"],
];
const CAMPOS_RUT = [["nit","NIT"],["razonSocial","Razón social"],["ciiu","Actividad CIIU"],["responsabilidades","Responsabilidades tributarias"],["direccion","Dirección"],["ciudad","Ciudad"],["fechaDocumento","Fecha del RUT","date"]];
const CAMPOS_CAM = [["tipoSociedad","Tipo de sociedad"],["representanteLegal","Representante legal"],["fechaMatricula","Fecha de matrícula","date"],["fechaRenovacion","Última renovación","date"],["estadoMatricula","Estado de la matrícula"],["fechaExpedicion","Fecha de expedición del certificado","date"]];

const clampPlazo = v => Math.max(0, Math.min(PLAZO_MAX, Math.round(n0(v))));
function estudioDe(clienteId){
  return S.estudios.find(e=>e.id===clienteId) || null;
}
function estudioVacio(c){
  return { clienteId:c.id, docs:[], rut:{ nit:c.nit||"", razonSocial:c.nombre||"", ciudad:c.ciudad||"", direccion:c.direccion||"" }, camara:{},
           eeff:{ act:{ anio:new Date().getFullYear()-1 }, ant:{ anio:new Date().getFullYear()-2 } },
           decision:{ estado:"Sin estudio", cupo:0, plazo:0, comentario:"" }, ia:null, _nuevo:true };
}
function credCfg(){
  const c=S.config;
  return { pctPat:n0(c.credPctPatrimonio ?? 10), pctCT:n0(c.credPctCapitalTrabajo ?? 20), pctIng:n0(c.credPctIngresosMes ?? 30),
           tope:n0(c.credCupoTope ?? 0), vigCam:n0(c.credVigenciaCamara ?? 30) };
}
function moraInterna(clienteId){
  const vs=S.ventas.filter(v=>v.clienteId===clienteId && v.estado!=="Anulada");
  let mora=0, saldoT=0; vs.forEach(v=>{ const s=saldo(v); saldoT+=s; if(s>0) mora=Math.max(mora,dias(v.vence||v.fecha,hoy())); });
  return { mora, saldo:saldoT, ventas:vs.length };
}

/** Indicadores, puntaje y cupo sugerido. Todo se recalcula en la página. */
function analizar(est, clienteId){
  const a=est.eeff?.act||{}, b=est.eeff?.ant||{}, cfg=credCfg();
  const has = o => CAMPOS_EEFF.some(([k])=>n0(o[k])!==0);
  const div = (x,y) => n0(y) ? n0(x)/n0(y) : null;
  const r = {
    liquidez: div(a.activoCorriente,a.pasivoCorriente),
    acida: div(n0(a.activoCorriente)-n0(a.inventarios),a.pasivoCorriente),
    endeud: div(a.pasivoTotal,a.activoTotal),
    capTrabajo: has(a) ? n0(a.activoCorriente)-n0(a.pasivoCorriente) : null,
    margen: div(a.utilidadNeta,a.ingresos),
    roe: div(a.utilidadNeta,a.patrimonio),
    crec: (n0(a.ingresos)&&n0(b.ingresos)) ? n0(a.ingresos)/n0(b.ingresos)-1 : null,
    antig: est.camara?.fechaMatricula ? dias(est.camara.fechaMatricula,hoy())/365.25 : null,
  };
  const tramo = (v, reglas, dflt=0) => { if(v==null) return null; for(const [cond,pts] of reglas) if(cond(v)) return pts; return dflt; };
  const tiposDoc = new Set((est.docs||[]).map(d=>d.tipo));
  const docsOk = ["RUT","Cámara de Comercio","Estados financieros año actual"].filter(t=>tiposDoc.has(t)).length;
  const items = [
    ["Liquidez (razón corriente)", r.liquidez==null?"—":fmtN(r.liquidez,2)+" veces", 20, tramo(r.liquidez,[[v=>v>=1.5,20],[v=>v>=1.2,14],[v=>v>=1,8]]), "≥ 1,5 ideal"],
    ["Prueba ácida", r.acida==null?"—":fmtN(r.acida,2)+" veces", 10, tramo(r.acida,[[v=>v>=1,10],[v=>v>=0.7,6],[v=>v>=0.5,3]]), "≥ 1,0 ideal"],
    ["Endeudamiento", r.endeud==null?"—":fmtN(r.endeud*100,1)+"%", 20, tramo(r.endeud,[[v=>v<=0.5,20],[v=>v<=0.65,13],[v=>v<=0.8,6]]), "≤ 50% ideal"],
    ["Margen neto", r.margen==null?"—":fmtN(r.margen*100,1)+"%", 15, tramo(r.margen,[[v=>v>=0.08,15],[v=>v>=0.04,11],[v=>v>=0.01,7],[v=>v>0,4]]), "≥ 8% ideal"],
    ["Rentabilidad del patrimonio", r.roe==null?"—":fmtN(r.roe*100,1)+"%", 10, tramo(r.roe,[[v=>v>=0.12,10],[v=>v>=0.05,7],[v=>v>0,4]]), "≥ 12% ideal"],
    ["Crecimiento en ventas", r.crec==null?"—":(r.crec>0?"+":"")+fmtN(r.crec*100,1)+"%", 10, tramo(r.crec,[[v=>v>=0.05,10],[v=>v>=0,7],[v=>v>=-0.1,3]]), "requiere 2 años"],
    ["Antigüedad de la empresa", r.antig==null?"—":fmtN(r.antig,1)+" años", 10, tramo(r.antig,[[v=>v>=5,10],[v=>v>=3,7],[v=>v>=1,4]],1), "según Cámara de Comercio"],
    ["Documentos completos", `${docsOk} de 3`, 5, Math.round(docsOk/3*5), "RUT, Cámara, estados financieros"],
  ];
  let score = items.reduce((s,i)=>s+(i[3]||0),0);
  const m = moraInterna(clienteId);
  let ajuste = 0; if(m.mora>60) ajuste=-20; else if(m.mora>30) ajuste=-10; else if(m.mora>0) ajuste=-4;
  score = Math.max(0, Math.min(100, score+ajuste));

  const alertas=[];
  const cam=est.camara||{};
  if(!tiposDoc.has("RUT")) alertas.push(["warn","Falta adjuntar el RUT."]);
  if(!tiposDoc.has("Cámara de Comercio")) alertas.push(["warn","Falta adjuntar el certificado de Cámara de Comercio."]);
  else if(cam.fechaExpedicion && dias(cam.fechaExpedicion,hoy())>cfg.vigCam) alertas.push(["warn",`El certificado de Cámara tiene ${dias(cam.fechaExpedicion,hoy())} días; se pide de máximo ${cfg.vigCam}.`]);
  if(cam.fechaRenovacion){ const y=new Date().getFullYear(), ry=Number(String(cam.fechaRenovacion).slice(0,4)); const lim=`${y}-03-31`;
    if(ry<y && hoy()>lim) alertas.push(["danger",`La matrícula mercantil no aparece renovada en ${y} (última: ${fecha(cam.fechaRenovacion)}).`]); }
  if(cam.estadoMatricula && !/activ/i.test(cam.estadoMatricula)) alertas.push(["danger",`Estado de la matrícula: ${cam.estadoMatricula}.`]);
  if(!has(a)) alertas.push(["warn","No hay estados financieros digitados: no se puede calcular un cupo."]);
  if(has(a) && n0(a.patrimonio)<=0) alertas.push(["danger","Patrimonio negativo o en cero."]);
  if(has(a) && Math.abs(n0(a.activoTotal)-n0(a.pasivoTotal)-n0(a.patrimonio)) > Math.max(1000, n0(a.activoTotal)*0.01))
    alertas.push(["warn","Activo total ≠ pasivo total + patrimonio. Revisa las cifras digitadas."]);
  if(n0(a.utilidadNeta)<0) alertas.push(["warn","La empresa reporta pérdida en el último año."]);
  if(m.mora>0) alertas.push([m.mora>30?"danger":"warn",`Mora interna actual de ${m.mora} días con saldo de ${fmt$(m.saldo)}.`]);
  if(est.rut?.nit && S.clientes.find(c=>c.id===clienteId)?.nit && norm(est.rut.nit).replace(/\D/g,"").slice(0,9)!==norm(S.clientes.find(c=>c.id===clienteId).nit).replace(/\D/g,"").slice(0,9))
    alertas.push(["warn","El NIT del RUT no coincide con el NIT registrado del cliente."]);

  let cat = score>=75?"A":score>=60?"B":score>=45?"C":"D";
  if(!has(a) || n0(a.patrimonio)<=0 || (cam.estadoMatricula && !/activ/i.test(cam.estadoMatricula))) cat="D";
  const plazo = { A:45, B:30, C:15, D:0 }[cat];
  const factor = { A:1, B:0.7, C:0.4, D:0 }[cat];
  const topes = [];
  if(n0(a.patrimonio)>0) topes.push([`${cfg.pctPat}% del patrimonio`, n0(a.patrimonio)*cfg.pctPat/100]);
  if(r.capTrabajo>0) topes.push([`${cfg.pctCT}% del capital de trabajo`, r.capTrabajo*cfg.pctCT/100]);
  if(n0(a.ingresos)>0) topes.push([`${cfg.pctIng}% de las ventas de un mes`, n0(a.ingresos)/12*cfg.pctIng/100]);
  const base = topes.length ? Math.min(...topes.map(t=>t[1])) : 0;
  let cupo = Math.floor(base*factor/100000)*100000;
  if(cfg.tope>0) cupo=Math.min(cupo,cfg.tope);
  return { r, items, score, ajuste, mora:m, cat, plazo, factor, topes, base, cupo, alertas, completo:has(a) };
}
function pillCred(estado){
  const m={ "Aprobado":"p-ok","Rechazado":"p-danger","En estudio":"p-warn","Solo contado":"p-info","Sin estudio":"p-mute" };
  return `<span class="pill ${m[estado]||"p-mute"}"><i></i>${esc(estado||"Sin estudio")}</span>`;
}
const CAT_TXT = { A:"Riesgo bajo", B:"Riesgo moderado", C:"Riesgo alto", D:"No financiable" };
const CAT_CLS = { A:"p-ok", B:"p-info", C:"p-warn", D:"p-danger" };

