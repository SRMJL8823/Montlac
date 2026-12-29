/* --------------------------------------------------------------- INSTRUCTIVO */
const GUIA = [
  ["empezar","Antes de empezar",`
    <ul><li><b>Entra con tu propia cuenta de Claude.</b> Abre el enlace de la plataforma en claude.ai, en el computador o en el celular. No compartas cuentas: cada mensaje enviado queda con el nombre de quien lo registró.</li>
    <li><b>Necesitas permiso para editar.</b> Si al guardar aparece «No tienes permiso para guardar cambios», pide a quien administra la plataforma permiso de Colaborador (Contributor), o de Editor si tu cuenta es de otra organización. Con permiso de solo lectura no se guarda nada.</li>
    <li><b>La primera vez, acepta el aviso para usar Claude.</b> Las respuestas que prepares cuentan en el uso de tu cuenta.</li>
    <li><b>Quien administra completa la «Información para responder»</b> (botón en Atención): horario, dirección, pagos, envíos, garantía y usos de los productos. Lo que falte ahí, Claude no lo inventa.</li></ul>`],
  ["responder","Responder a un cliente",`
    <ol><li>En <b>Atención</b>, busca al cliente por nombre o teléfono. Si es nuevo, presiona <b>Nueva conversación</b> y elige el canal.</li>
    <li>Copia el mensaje del cliente en WhatsApp, Instagram o TikTok y pégalo en <b>Mensaje nuevo del cliente</b>. Si son varios mensajes o una foto, usa <b>Agregar captura</b>.</li>
    <li>Presiona <b>Preparar respuesta</b>. Claude escribe la respuesta, propone la cotización si ya hay datos y actualiza la ficha.</li>
    <li>Lee la respuesta completa y corrígela si hace falta. Atiende los avisos amarillos y rojos.</li>
    <li>Presiona <b>Copiar</b> y pégala en el chat del cliente, o usa <b>Abrir en WhatsApp</b>. Envíala tú.</li>
    <li>Vuelve y presiona <b>Ya la envié</b>. Así queda en el historial y el equipo sabe que está atendido.</li></ol>
    <p><b>Notas de voz:</b> escúchalas y escribe lo que dijo el cliente. <b>Para retomar a alguien que no contestó:</b> deja vacío el mensaje, escribe la idea en <b>Indicación para Claude</b> y prepara la respuesta.</p>`],
  ["cotizar","Cotizar desde el chat",`
    <ol><li>Si el cliente ya compra con Montlac, elige su nombre en <b>Cliente registrado</b> antes de preparar la respuesta. Así se usan sus precios; si no, salen los de lista.</li>
    <li>Cuando el cliente ya dijo producto, presentación y cantidad (o m²), aparece la <b>Cotización propuesta</b>. Compárala con lo que pidió.</li>
    <li>Presiona <b>Crear cotización</b>. Queda en Borrador con su número COT, y el número y el total se completan solos en el mensaje.</li>
    <li>Con <b>Revisar</b> la abres para ajustar productos, cantidades o descuentos autorizados. Si cambia el total, corrígelo también en el mensaje: la plataforma lo marca en rojo si no coincide.</li>
    <li>Presiona <b>Descargar PDF</b>, adjúntalo en el chat y marca <b>Ya la envié</b>. La cotización pasa a Enviada y el cliente a Cotizado.</li></ol>
    <p>Los precios, el IVA y los totales salen de <b>Lista de precios</b>, no de Claude. Si un precio está mal, corrígelo allá.</p>`],
  ["crm","Llevar el CRM",`
    <div class="tablewrap"><table><thead><tr><th>Etapa</th><th>Qué significa</th><th>Quién la cambia</th></tr></thead><tbody>
    <tr><td>Nuevo</td><td>Escribió y nadie le ha respondido.</td><td>Automática</td></tr><tr><td>Contactado</td><td>Ya le respondimos.</td><td>Automática, con «Ya la envié»</td></tr>
    <tr><td>Cotizado</td><td>Tiene una cotización enviada.</td><td>Automática, al marcar que enviaste el PDF</td></tr><tr><td>Negociación</td><td>Discute precio, plazo o condiciones.</td><td>Claude la propone; tú puedes cambiarla</td></tr>
    <tr><td>Ganado / Perdido</td><td>Compró, o no va a comprar.</td><td>Siempre una persona</td></tr></tbody></table></div>
    <ul><li><b>Interés:</b> caliente quiere comprar ya, tibio pidió precio, frío solo pregunta.</li>
    <li><b>Seguimientos:</b> Claude propone el próximo paso con fecha. Agrega los tuyos y márcalos cuando los hagas.</li>
    <li><b>Ficha:</b> si corriges un dato, Claude ya no lo cambia.</li>
    <li>Cuando el cliente compre, márcalo <b>Ganado</b>, abre su cotización y presiona <b>Convertir en venta</b>.</li></ul>`],
  ["dia","Rutina diaria",`
    <ul><li><b>Al abrir:</b> en Atención, entra a <b>Por responder</b> y deja el contador en cero. Después revisa <b>Seguimientos</b>.</li>
    <li><b>Durante el día:</b> pasa a la plataforma cada mensaje nuevo que pida precio, producto o cotización.</li>
    <li><b>Al cerrar:</b> repite <b>Por responder</b> y revisa los <b>Calientes</b>: ninguno debería quedar sin un próximo paso.</li></ul>`],
  ["revisar","Qué revisar antes de enviar",`
    <ul><li>El producto y la presentación son los que pidió el cliente.</li><li>La cantidad tiene sentido para la obra. Con m², confirma el rendimiento de la ficha técnica.</li>
    <li>El cliente registrado es el correcto; de eso dependen los precios.</li><li>No promete inventario, fecha de entrega ni resultados que no hayas confirmado.</li><li>No hay avisos rojos sin resolver.</li></ul>
    <p><b>Consulta con el responsable antes de responder:</b> descuentos, crédito o cupo, reclamos, precio de epóxicos (dependen de la TRM del día) y preguntas técnicas sin respuesta en la ficha.</p>`],
  ["limites","Qué no hace la plataforma",`
    <ul><li>No recibe ni envía mensajes de WhatsApp, Instagram o TikTok. Siempre los copia y envía una persona.</li><li>No avisa cuando llega un mensaje nuevo: hay que revisar las apps.</li>
    <li>No confirma pagos, inventario ni despachos.</li><li>No escucha notas de voz.</li><li>Claude puede equivocarse. Quien envía el mensaje responde por él.</li></ul>`],
  ["problemas","Si algo falla",`
    <div class="tablewrap"><table><thead><tr><th>Qué ves</th><th>Qué hacer</th></tr></thead><tbody>
    <tr><td>«No tienes permiso para guardar cambios»</td><td>Pide permiso de Colaborador a quien administra la plataforma; de Editor si tu cuenta es de otra organización.</td></tr>
    <tr><td>«Claude está ocupado o llegaste a tu límite»</td><td>Espera unos minutos. El mensaje del cliente ya quedó guardado; mientras tanto responde tú.</td></tr>
    <tr><td>El botón Preparar respuesta está gris</td><td>Abre la plataforma en claude.ai con tu sesión iniciada.</td></tr>
    <tr><td>Un valor marcado en rojo</td><td>Compáralo con Lista de precios o con la cotización y corrige el mensaje.</td></tr>
    <tr><td>El producto no aparece en la propuesta</td><td>Revisa en Lista de precios que esté activo y tenga precio.</td></tr>
    <tr><td>Pegaste un mensaje equivocado</td><td>Usa «Quitar» debajo del mensaje.</td></tr></tbody></table></div>`],
];
function vistaGuia(){
  return `<div class="pagehead"><div><h1>Instructivo</h1><p>Cómo atender y cotizar por WhatsApp, Instagram y TikTok con la plataforma.</p></div><button class="btn btn-primary spacer" data-go="atencion">Ir a Atención</button></div>
  <ol class="pasos">${[["Pega","el mensaje del cliente"],["Prepara","la respuesta con Claude"],["Revisa","texto, productos y precios"],["Envía","tú, desde la app del canal"],["Marca","«Ya la envié»"]].map(([a,t])=>`<li><b>${a}</b><span>${t}</span></li>`).join("")}</ol>
  <div class="guia-nav">${GUIA.map(([id,t])=>`<button class="btn btn-sm" data-sec="${id}">${t}</button>`).join("")}</div>
  <div class="stack">${GUIA.map(([id,t,h])=>`<section class="card guia" id="g-${id}"><div class="card-h"><h2>${t}</h2></div><div class="card-b">${h}</div></section>`).join("")}</div>`;
}
CABLES.guia = () => $$("[data-sec]").forEach(b=>b.onclick=()=>$("#g-"+b.dataset.sec).scrollIntoView({ behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth" }));

/* Si se publica una versión nueva mientras alguien trabaja, la página recarga con lo que tenía escrito. */
function arrancar(d){
  if(d && TABS.some(t=>t[0]===d.tab)){ S.tab=d.tab; S.edit=d.edit||null; S.editTipo=d.editTipo||null; S.abierta=d.abierta||null; S.nueva=d.nueva||S.nueva; S.infoAbierta=d.infoAbierta||null;
    for(const [k,v] of Object.entries(d.borr||{})) S.borr[k]={ ...v, imgs:[] }; }
  boot();
}
window.claude?.hot?.snapshot?.(()=>({ tab:S.tab, edit:S.edit, editTipo:S.editTipo, abierta:S.abierta, nueva:S.nueva, infoAbierta:S.infoAbierta, borr:Object.fromEntries(Object.entries(S.borr).map(([k,v])=>[k,{ ...v, imgs:[] }])) }));
if(window.claude?.hot?.ready) window.claude.hot.ready(arrancar); else arrancar(window.claude?.hot?.data);
