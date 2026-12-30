/* --------------------------------------------------------------- EMPRESA */
const CAMPOS_EMP = [["empresa","Razón social"],["actividad","Actividad"],["nit","NIT"],["email","Correo"],["telefono","Teléfono"],["ciudad","Ciudad"],["direccion","Dirección",2],
  ["iva","IVA %","number"],["validezDias","Validez de cotizaciones (días)","number"],
  ["proveedorNombre","Proveedor por defecto (OC)"],["proveedorNit","NIT del proveedor"],["proveedorContacto","Contacto del proveedor"],["proveedorTelefono","Teléfono del proveedor"],["proveedorEmail","Correo del proveedor"],
  ["credPctPatrimonio","Crédito: % del patrimonio","number"],["credPctCapitalTrabajo","Crédito: % del capital de trabajo","number"],["credPctIngresosMes","Crédito: % de ventas de un mes","number"],
  ["credCupoTope","Crédito: tope por cliente (0 = sin tope)","number"],["credVigenciaCamara","Vigencia máx. Cámara de Comercio (días)","number"]];
function vistaEmpresa(){
  const c=S.config;
  return `<div class="pagehead"><div><h1>Datos de la empresa</h1><p>Aparecen en el encabezado de cotizaciones, ventas, remisiones y órdenes de compra.</p></div></div>
  <section class="card"><div class="card-b stack">
    <div class="endoso"><img src="${MTL_H_COLOR}" alt="Montlac — Building better together" style="height:44px;width:auto"><div class="sello"><small>Marca de producto</small><img src="${GMI_WHITE}" alt="GMI" style="height:26px"></div></div>
    <div class="g4">${CAMPOS_EMP.map(([k,l,t])=>`<label class="f ${t===2?"span2":""}"><span>${l}</span><input type="${t==="number"?"number":"text"}" id="cf-${k}" data-cf="${k}" value="${esc(c[k]??"")}"></label>`).join("")}</div>
    <label class="f"><span>Términos y condiciones (cotizaciones)</span><textarea id="cf-terminos" data-cf="terminos">${esc(c.terminos)}</textarea></label>
    <label class="f"><span>Nota para sistemas epóxicos</span><textarea id="cf-nota" data-cf="notaEpoxicos">${esc(c.notaEpoxicos)}</textarea></label>
    <div class="row"><button class="btn btn-primary" id="cf-guardar">Guardar datos</button></div>
  </div></section>
  ${seccionCorreoOfertas()}
  ${seccionRespaldos()}`;
}
function seccionCorreoOfertas(){
  const c=S.config.email||"info@montlac.com", g=S.gmailEstado;
  return `<section class="card" style="margin-top:16px"><div class="card-h"><h2>Correo de ofertas</h2>
      <span class="spacer">${g==="ok"?`<span class="pill p-ok"><i></i>Gmail conectado</span>`:g==="no"?`<span class="pill p-danger"><i></i>Gmail no conectado</span>`:g==="reauth"?`<span class="pill p-warn"><i></i>Reconectar Gmail</span>`:""}</span></div>
    <div class="card-b stack">
      <p style="margin:0">Las ofertas, ventas y remisiones se envían desde tu Gmail con el PDF adjunto y copia a <b>${esc(c)}</b>. Para que el cliente las reciba con la dirección de Montlac, configura una sola vez en Gmail el envío como ${esc(c)} usando el servidor de correo de Hostinger.</p>
      <div class="row">${S.mcp?`<button class="btn btn-sm" id="gm-check">Comprobar conexión de Gmail</button>`:`<span class="hint">Esta vista no puede usar conectores. Abre la plataforma en claude.ai.</span>`}</div>
      <ol style="margin:0;padding-left:20px;display:grid;gap:6px;font-size:13px">
        <li>En claude.ai → <b>Configuración → Conectores</b>, conecta <b>Gmail</b> con tu cuenta.</li>
        <li>En Gmail → <b>Configuración (rueda) → Ver todos los ajustes → Cuentas e importación → Enviar como → Añadir otra dirección de correo</b>. Nombre: <b>${esc(S.config.empresa||"Montlac Cap")}</b>, correo: <b>${esc(c)}</b>.</li>
        <li>Servidor SMTP <span class="tag">smtp.hostinger.com</span>, puerto <span class="tag">465</span> con SSL. Usuario: <b>${esc(c)}</b>. Contraseña: la del buzón en Hostinger.</li>
        <li>Gmail envía un código a ${esc(c)}. Ábrelo en el webmail de Hostinger (<b>mail.hostinger.com</b>) y confírmalo.</li>
        <li>En «Enviar como», marca <b>${esc(c)}</b> como <b>predeterminada</b> y elige «Responder desde la misma dirección a la que se envió el mensaje».</li>
        <li>Envía una oferta de prueba a tu propio correo y revisa con qué remitente llega.</li>
      </ol>
      <p class="hint" style="margin:0">Si la oferta llega con tu dirección personal, la copia a ${esc(c)} y el texto del correo le indican al cliente que responda a Montlac.</p>
    </div></section>`;
}
CABLES.empresa = () => {
  cablearRespaldos();
  const gc=$("#gm-check"); if(gc) gc.onclick = async () => {
    try{ const r=await S.mcp.listTools(); const g=(r?.servers||[]).find(x=>/gmail/i.test(x.server));
      S.gmailEstado = !g ? "no" : g.authStatus==="needs_reauth" ? "reauth" : "ok";
      toast(S.gmailEstado==="ok"?"Gmail está conectado.":S.gmailEstado==="reauth"?"Reconecta Gmail en claude.ai → Configuración → Conectores.":"Gmail no está conectado. Agrégalo en claude.ai → Configuración → Conectores.");
    }catch(e){ S.gmailEstado="no"; toast("No se pudo comprobar la conexión de Gmail."); }
    pintar();
  };
  $("#cf-guardar").onclick = async () => {
    const o={...S.config}; $$("[data-cf]").forEach(el => o[el.dataset.cf] = el.type==="number" ? n0(el.value) : el.value);
    try{ await S.db.doc("config/general").set(o); toast("Datos de la empresa guardados."); }catch(e){ toast(errMsg(e)); }
  };
};

