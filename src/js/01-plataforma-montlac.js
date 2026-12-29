/* =====================================================================
   PLATAFORMA MONTLAC · Building better together
   Identidad: Manual de identidad corporativa Montlac (edición 01 · 2026). GMI es la marca de producto.
   Cotizaciones · Ventas · Remisiones · Órdenes de compra · Cartera
   Precios · Clientes · Transportadores
   Datos en la base compartida del artifact (capacidad `db`).
   ===================================================================== */

const DEF_CONFIG = {
  empresa:"Montlac Cap", actividad:"Industrias químicas", nit:"901992856-1",
  email:"Info@montlac.com", telefono:"", direccion:"", ciudad:"",
  marca:"GMI", iva:19, validezDias:15,
  credPctPatrimonio:10, credPctCapitalTrabajo:20, credPctIngresosMes:30, credCupoTope:0, credVigenciaCamara:30,
  proveedorNombre:"GMI", proveedorNit:"", proveedorContacto:"", proveedorTelefono:"", proveedorEmail:"info@gmi.com",
  terminos:"Precios en pesos colombianos antes de IVA. Sujetos a disponibilidad de inventario.",
  notaEpoxicos:"Nuestros sistemas epóxicos se ofertan según el día de la oferta y la TRM.",
};

const TIPOS = {
  cot:{ col:"cotizaciones", pref:"COT", titulo:"Cotización",       plural:"Cotizaciones",
        estados:["Borrador","Enviada","Aprobada","Perdida"] },
  ven:{ col:"ventas",       pref:"FV",  titulo:"Venta",            plural:"Ventas",
        estados:["Activa","Anulada"] },
  rem:{ col:"remisiones",   pref:"REM", titulo:"Remisión",         plural:"Remisiones",
        estados:["Pendiente","En ruta","Entregada","Anulada"] },
  oc: { col:"ordenes",      pref:"OC",  titulo:"Orden de compra",  plural:"Órdenes de compra",
        estados:["Emitida","Confirmada","Recibida","Anulada"] },
};

const S = {
  db:null, user:null, meId:null, meName:"",
  ready:{}, config:{...DEF_CONFIG},
  productos:[], clientes:[], transportadores:[], cotizaciones:[], ventas:[], remisiones:[], ordenes:[], prospectos:[],
  infoAt:{}, infoAbierta:null, abierta:null, nueva:null, borr:{}, atBusy:null, atMsg:null, atStop:null, cotBusy:false,
  tab:"inicio", edit:null, editTipo:null,
  f:{ q:"", estado:"", cat:"" },
  ent:null,           // cliente / transportador en edición
  carteraAbierta:null, abono:null, confirmar:null,
  precioDirty:{},
  estudios:[], cred:null, assets:null, sample:null, iaBusy:null, iaMsg:null, subiendo:false,
  mcp:null, lectura:null, recep:null, firmando:false, correo:null, enviando:false, rutFile:null, gmailEstado:null,
};

