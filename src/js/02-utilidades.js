/* --------------------------------------------------------------- utilidades */
const $  = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const n0 = v => Number(v) || 0;
const fmt$ = v => "$ " + new Intl.NumberFormat("es-CO",{maximumFractionDigits:0}).format(Math.round(n0(v)));
const fmtN = (v,d=0) => new Intl.NumberFormat("es-CO",{minimumFractionDigits:d,maximumFractionDigits:d}).format(n0(v));
const fmtQ = v => fmtN(v, Number.isInteger(n0(v)) ? 0 : 2);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const hoy = () => { const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
const fecha = iso => { if(!iso) return "—"; const p=String(iso).slice(0,10).split("-"); return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:iso; };
const dias = (a,b) => { const x=new Date(String(a).slice(0,10)+"T00:00:00"), y=new Date(String(b).slice(0,10)+"T00:00:00"); return isNaN(x)||isNaN(y)?0:Math.round((y-x)/864e5); };
const sumarDias = (iso,n) => { const d=new Date(String(iso).slice(0,10)+"T00:00:00"); d.setDate(d.getDate()+n0(n)); return d.toISOString().slice(0,10); };
const norm = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const uid = p => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const clone = o => JSON.parse(JSON.stringify(o));
function toast(m){ $(".toast")?.remove(); const t=document.createElement("div"); t.className="toast"; t.setAttribute("role","status"); t.textContent=m; document.body.appendChild(t); setTimeout(()=>t.remove(),3200); }
function errMsg(e){
  if(e?.code==="invalid_argument") return "No tienes permiso para guardar cambios en este enlace.";
  if(e?.code==="quota_exceeded") return "La base de datos está llena. Elimina documentos antiguos.";
  return "No se pudo guardar. Revisa la conexión e inténtalo de nuevo.";
}

