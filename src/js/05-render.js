/* --------------------------------------------------------------- render */
function render(html){
  const a=document.activeElement, id=a?.id, ss=a?.selectionStart, se=a?.selectionEnd;
  $("#app").innerHTML = html;
  if(id){ const el=document.getElementById(id); if(el){ el.focus({preventScroll:true}); try{ if(ss!=null) el.setSelectionRange(ss,se); }catch(_){} } }
}
const TABS = [
  ["inicio","Inicio"],["atencion","Atención"],["guia","Instructivo"],["cot","Cotizaciones"],["ven","Ventas"],["rem","Remisiones"],["oc","Órdenes de compra"],
  ["cartera","Cartera"],["credito","Crédito"],["precios","Lista de precios"],["clientes","Clientes"],["transp","Transportadores"],["empresa","Empresa"],
];
function pintar(){
  if(S.db && !(S.ready.config && S.ready.productos)){ render(cabecera()+`<div class="loading">Cargando Plataforma Montlac…</div>`); return; }
  const pend = S.remisiones.filter(r=>r.estado==="Pendiente"||r.estado==="En ruta").length;
  const venc = S.ventas.filter(v => saldo(v)>0 && dias(v.vence||v.fecha,hoy())>0).length;
  const resp = S.prospectos.filter(porResponder).length;
  render(`${cabecera()}
    <nav class="tabs"><div class="tabs-in" role="tablist">${TABS.map(([id,t]) =>
      `<button class="tab" role="tab" data-tab="${id}" aria-selected="${S.tab===id}">${t}${
        id==="atencion"&&resp?`<span class="badge">${resp}</span>`:id==="rem"&&pend?`<span class="badge">${pend}</span>`:id==="cartera"&&venc?`<span class="badge">${venc}</span>`:""}</button>`).join("")}
    </div></nav>
    <main>${!S.db ? vistaSinBase() : vista()}</main>`);
  $$(".tab").forEach(b => b.onclick = () => { S.tab=b.dataset.tab; S.edit=null; S.ent=null; S.abierta=null; S.infoAbierta=null; S.cred=null; S.iaMsg=null; S.confirmar=null; S.correo=null; S.lectura=null; S.recep=null; FIRMA={ trazos:[], actual:null }; S.f={q:"",estado:"",cat:""}; pintar(); window.scrollTo(0,0); });
  cablear();
}
function cabecera(){
  return `<header class="topbar"><div class="topbar-in">
      <img class="isologo" src="${MTL_H_NEG}" alt="Montlac — Building better together">
      <div class="co"><b>Plataforma comercial</b><span>${esc(S.config.empresa||"Montlac Cap")} · NIT ${esc(S.config.nit||"")}</span></div>
      <div class="who"><span>${esc(S.meName)}</span>
        <div class="endoso-top" title="GMI, una marca de Montlac"><img src="${GMI_NAVY}" alt="GMI — We Build Trust"></div></div>
    </div><div class="grad"></div></header>`;
}
function vistaSinBase(){
  return `<div class="card" style="max-width:560px;margin:40px auto"><div class="card-b stack">
    <h2>No hay conexión con los datos</h2>
    <p class="hint">Esta vista no puede leer la base compartida. Abre el enlace dentro de claude.ai con tu sesión iniciada.</p></div></div>`;
}
function vista(){
  if(["cot","ven","rem","oc"].includes(S.tab)) return S.edit ? vistaEditor() : vistaLista(S.tab);
  return ({ inicio:vistaInicio, atencion:vistaAtencion, guia:vistaGuia, cartera:vistaCartera, credito:vistaCredito, precios:vistaPrecios, clientes:vistaClientes,
            transp:vistaTransp, empresa:vistaEmpresa })[S.tab]();
}
const CABLES = {};
function cablear(){
  (CABLES[S.tab] || (()=>{}))();
  $$("[data-go]").forEach(b => b.onclick = () => irA(b.dataset.go, b.dataset.id));
}
function irA(tab, id){
  S.tab=tab; S.confirmar=null; S.f={q:"",estado:"",cat:""};
  if(id && TIPOS[tab]){ const d=S[TIPOS[tab].col].find(x=>x.id===id); S.edit=d?clone(d):null; S.editTipo=tab; }
  else S.edit=null;
  pintar(); window.scrollTo(0,0);
}

