/* --------------------------------------------------------------- precios por cliente */
function precioCliente(p, clienteId, credito){
  const base = credito && n0(p.precioCredito) ? n0(p.precioCredito) : n0(p.precio);
  const c = clienteId ? S.clientes.find(x=>x.id===clienteId) : null;
  if(!c) return base;
  const esp = c.listaPrecios?.[p.id];
  if(esp!=null && esp!=="") return n0(esp);
  return Math.round(base*(1-n0(c.descuento)/100));
}
const esCredito = (tipo, d) => tipo==="ven" && d?.formaPago==="Crédito";
function exclusivosDe(clienteId){ return (clienteId && S.clientes.find(x=>x.id===clienteId)?.productos) || []; }
function itemExclusivo(x){ return { productoId:"", exclusivoId:x.id, descripcion:x.descripcion||"", presentacion:x.presentacion||"", rendimiento:x.rendimiento||"", cantidad:1, precio:n0(x.precio), desc:0 }; }
function repreciar(d, tipo){
  if(tipo==="oc"||tipo==="rem") return;
  d.items.forEach(it => { const p=S.productos.find(x=>x.id===it.productoId); if(p){ it.precio=precioCliente(p,d.clienteId,esCredito(tipo,d)); delete it.precioOC; } });
}
function opcionesProductos(d, tipo){
  const ex = tipo==="oc" ? [] : exclusivosDe(d.clienteId);
  const c = d.clienteId ? S.clientes.find(x=>x.id===d.clienteId) : null;
  const tieneEsp = c && (n0(c.descuento) || Object.keys(c.listaPrecios||{}).length);
  return `<option value="">${tipo==="oc"?"Agregar producto (precio de costo)…":tieneEsp?`Agregar producto con precios de ${esc(c.nombre)}…`:"Agregar producto de la lista…"}</option>
    ${ex.length?`<optgroup label="Productos exclusivos de ${esc(c?.nombre||"cliente")}">${ex.map(x=>`<option value="x:${esc(x.id)}">${esc(x.descripcion)} · ${esc(x.presentacion)} — ${fmt$(x.precio)}</option>`).join("")}</optgroup>`:""}
    ${categorias().map(cat=>`<optgroup label="${esc(cat)} · ${esc(marcaDeCat(cat))}">${productosOrdenados().filter(p=>p.categoria===cat && p.activo!==false).map(p=>{
      const cr = esCredito(tipo,d), pr = tipo==="oc" ? n0(p.costo) : precioCliente(p,d.clienteId,cr), lista = cr&&n0(p.precioCredito)?n0(p.precioCredito):n0(p.precio);
      return `<option value="${esc(p.id)}">${esc(p.categoria)} · ${esc(p.presentacion)} — ${fmt$(pr)}${tipo!=="oc"&&pr!==lista?" (especial)":cr&&n0(p.precioCredito)?" (crédito)":""}</option>`; }).join("")}</optgroup>`).join("")}`;
}

/* Sección de la ficha del cliente: descuento, precios especiales y productos exclusivos */
function seccionPreciosCliente(x){
  x.listaPrecios = x.listaPrecios || {}; x.productos = x.productos || [];
  const q = norm(S.fPrecioCli||"");
  const ps = productosOrdenados().filter(p=>p.activo!==false && (!q || norm(p.categoria+" "+p.presentacion).includes(q)));
  const nEsp = Object.keys(x.listaPrecios).length;
  return `<details class="sub" ${S.abrirPreciosCli?"open":""} id="det-precios"><summary><b>Precios y productos del cliente</b>
      <span class="hint">${n0(x.descuento)?`descuento general ${fmtN(x.descuento,1)}% · `:""}${nEsp} precio(s) especial(es) · ${x.productos.length} producto(s) exclusivo(s)</span></summary>
    <div class="stack" style="margin-top:12px">
      <div class="row"><label class="f" style="width:200px"><span>Descuento general sobre la lista (%)</span><input type="number" step="0.5" min="0" max="90" id="pc-desc" value="${esc(x.descuento??"")}" placeholder="0"></label>
        <label class="f" style="flex:1;min-width:200px"><span>Buscar producto</span><input type="search" id="pc-q" value="${esc(S.fPrecioCli||"")}" placeholder="GMLATEX, cuñete…"></label></div>
      <p class="hint" style="margin:0">Un precio especial reemplaza la lista y el descuento general para ese producto. Déjalo vacío para usar la lista con el descuento.</p>
      <div class="tablewrap" style="max-height:360px;overflow-y:auto"><table class="items"><thead><tr><th>Producto</th><th class="r">Lista</th><th class="r">Con descuento</th><th class="r">Precio especial</th></tr></thead><tbody>
        ${ps.map(p=>`<tr><td>${esc(p.categoria)} · ${esc(p.presentacion)}</td><td class="r num hint">${fmt$(p.precio)}</td>
          <td class="r num">${fmt$(Math.round(n0(p.precio)*(1-n0(x.descuento)/100)))}</td>
          <td class="r"><input class="w-prc" type="number" min="0" id="lp-${esc(p.id)}" data-lp="${esc(p.id)}" value="${esc(x.listaPrecios[p.id]??"")}" placeholder="—"></td></tr>`).join("")}
      </tbody></table></div>
      <div class="row"><b style="font-size:13px">Productos exclusivos de este cliente</b><button class="btn btn-sm spacer" id="ex-add">Agregar producto exclusivo</button></div>
      ${x.productos.length?`<div class="tablewrap"><table class="items"><thead><tr><th>Producto</th><th>Presentación</th><th>Rend. m²</th><th class="r">Precio</th><th></th></tr></thead><tbody>
        ${x.productos.map((e,i)=>`<tr><td><input type="text" id="ex-${i}-d" data-ex="${i}" data-k="descripcion" value="${esc(e.descripcion)}" placeholder="Nombre"></td>
          <td><input type="text" id="ex-${i}-p" data-ex="${i}" data-k="presentacion" value="${esc(e.presentacion)}" placeholder="Galón, cuñete…"></td>
          <td><input type="text" id="ex-${i}-r" data-ex="${i}" data-k="rendimiento" value="${esc(e.rendimiento)}" style="width:80px"></td>
          <td class="r"><input class="w-prc" type="number" min="0" id="ex-${i}-v" data-ex="${i}" data-k="precio" value="${esc(e.precio)}"></td>
          <td><button class="btn btn-x" data-exq="${i}" aria-label="Quitar producto">×</button></td></tr>`).join("")}</tbody></table></div>`
        :`<p class="hint" style="margin:0">Productos que solo vende a este cliente (por ejemplo un color o un empaque a la medida). Aparecen primero al cotizar o vender.</p>`}
    </div></details>`;
}
function cablearPreciosCliente(){
  const x=S.ent?.data; if(!x || S.ent.tipo!=="clientes") return;
  const det=$("#det-precios"); if(det) det.ontoggle = () => S.abrirPreciosCli = det.open;
  const ds=$("#pc-desc"); if(ds) ds.onchange = () => { x.descuento = ds.value===""?0:Math.min(90,n0(ds.value)); pintar(); };
  const q=$("#pc-q"); if(q) q.oninput = () => { S.fPrecioCli=q.value; pintar(); };
  $$("[data-lp]").forEach(el => el.onchange = () => { if(el.value==="") delete x.listaPrecios[el.dataset.lp]; else x.listaPrecios[el.dataset.lp]=Math.round(n0(el.value)); });
  $$("[data-ex]").forEach(el => el.oninput = () => { const e=x.productos[+el.dataset.ex]; e[el.dataset.k] = el.dataset.k==="precio" ? n0(el.value) : el.value; });
  const add=$("#ex-add"); if(add) add.onclick = () => { x.productos.push({ id:uid("px"), descripcion:"", presentacion:"", rendimiento:"", precio:0 }); S.abrirPreciosCli=true; pintar(); };
  $$("[data-exq]").forEach(b => b.onclick = () => { x.productos.splice(+b.dataset.exq,1); pintar(); });
}

