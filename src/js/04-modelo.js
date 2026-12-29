/* --------------------------------------------------------------- modelo */
function productosOrdenados(){
  return [...S.productos].sort((a,b) => n0(a.orden)-n0(b.orden) || String(a.categoria).localeCompare(b.categoria));
}
function categorias(){ return [...new Set(productosOrdenados().map(p=>p.categoria))]; }
function margen(p){ return n0(p.precio) ? (1 - n0(p.costo)/n0(p.precio))*100 : 0; }
function prodNombre(p){ return `${p.categoria} · ${p.presentacion}`; }

function siguienteNumero(tipo){
  const t = TIPOS[tipo];
  const max = S[t.col].reduce((m,d) => { const k = parseInt(String(d.numero||"").replace(/\D/g,""),10); return isNaN(k)?m:Math.max(m,k); }, 0);
  return `${t.pref}-${String(max+1).padStart(4,"0")}`;
}
function snapCliente(c){
  return c ? { clienteId:c.id, cliente:{ nombre:c.nombre||"", nit:c.nit||"", contacto:c.contacto||"", cargo:c.cargo||"",
    telefono:c.telefono||"", email:c.email||"", direccion:c.direccion||"", ciudad:c.ciudad||"" } }
           : { clienteId:"", cliente:{ nombre:"", nit:"", contacto:"", cargo:"", telefono:"", email:"", direccion:"", ciudad:"" } };
}
function snapTransp(t){
  return t ? { transportadorId:t.id, transporte:{ empresa:t.empresa||"", nit:t.nit||"", conductor:t.conductor||"",
    cedula:t.cedula||"", telefono:t.telefono||"", placa:t.placa||"", vehiculo:t.vehiculo||"" } }
           : { transportadorId:"", transporte:{ empresa:"", nit:"", conductor:"", cedula:"", telefono:"", placa:"", vehiculo:"" } };
}
function nuevoDoc(tipo){
  const base = { numero:siguienteNumero(tipo), fecha:hoy(), items:[], observaciones:"", estado:TIPOS[tipo].estados[0],
                 autorId:S.meId||"", creado:new Date().toISOString(), _nuevo:true };
  if(tipo==="cot") return { ...base, ...snapCliente(null), validez:n0(S.config.validezDias)||15, ...snapTransp(null) };
  if(tipo==="ven") return { ...base, ...snapCliente(null), formaPago:"Crédito", plazo:30, vence:sumarDias(hoy(),30),
                            ordenCliente:"", factura:"", cotizacionId:"", abonos:[] };
  if(tipo==="rem") return { ...base, ...snapCliente(null), ...snapTransp(null), ventaId:"", direccionEntrega:"",
                            guia:"", flete:0, fechaEntrega:"", recibidoPor:"", recibidoCc:"" };
  if(tipo==="oc")  return { ...base, proveedor:{ nombre:S.config.proveedorNombre||"GMI", nit:S.config.proveedorNit||"",
                            contacto:S.config.proveedorContacto||"", telefono:S.config.proveedorTelefono||"", email:S.config.proveedorEmail||"" },
                            entrega:sumarDias(hoy(),8), lugarEntrega:S.config.direccion||"", ...snapTransp(null), condiciones:"Crédito 30 días" };
}
function itemDesde(p, tipo, clienteId){
  return { productoId:p.id, descripcion:p.categoria, presentacion:p.presentacion, rendimiento:p.rendimiento??"",
           cantidad:1, precio: tipo==="oc" ? n0(p.costo) : precioCliente(p, clienteId, esCredito(tipo, S.edit)), desc:0 };
}
function totales(d){
  const ivaPct = n0(d.ivaPct ?? S.config.iva ?? 19);
  let bruto=0, desc=0;
  (d.items||[]).forEach(it => { const b=n0(it.cantidad)*n0(it.precio); bruto+=b; desc+=b*n0(it.desc)/100; });
  const base=bruto-desc, iva=base*ivaPct/100;
  return { bruto, desc, base, ivaPct, iva, total:base+iva };
}
function pagado(v){ return (v.abonos||[]).reduce((s,a)=>s+n0(a.valor),0); }
function saldo(v){
  if(v.estado==="Anulada") return 0;
  if(v.formaPago==="Contado") return 0;
  return Math.max(0, totales(v).total - pagado(v));
}
function estadoPago(v){
  if(v.estado==="Anulada") return ["Anulada","p-mute"];
  const s=saldo(v);
  if(s<=0.5) return ["Pagada","p-ok"];
  const d=dias(v.vence||v.fecha, hoy());
  if(d>0) return [`Vencida ${d} d`, d>30?"p-danger":"p-warn"];
  return [pagado(v)>0?"Abonada":"Por cobrar","p-info"];
}
function pillEstado(tipo, e){
  const m = { Borrador:"p-mute", Enviada:"p-info", Aprobada:"p-ok", Perdida:"p-danger",
              Activa:"p-ok", Anulada:"p-mute", Pendiente:"p-warn", "En ruta":"p-info", Entregada:"p-ok",
              Emitida:"p-info", Confirmada:"p-warn", Recibida:"p-ok" };
  return `<span class="pill ${m[e]||"p-mute"}"><i></i>${esc(e)}</span>`;
}
function remisionesDeVenta(v){ return S.remisiones.filter(r => r.ventaId===v.id && r.estado!=="Anulada"); }

