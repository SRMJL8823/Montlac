/* --------------------------------------------------------------- arranque */
async function boot(){
  try{ S.db = await window.claude?.use?.("db") ?? null; }catch(_){ S.db=null; }
  try{ S.user = await window.claude?.use?.("user") ?? null; }catch(_){ S.user=null; }
  window.claude?.use?.("assets")?.then(a => { S.assets=a||null; pintar(); }).catch(()=>{});
  window.claude?.use?.("sample")?.then(a => { S.sample=a||null; pintar(); }).catch(()=>{});
  window.claude?.use?.("mcp")?.then(a => { S.mcp=a||null; pintar(); }).catch(()=>{});
  if(S.user){
    try{ S.meId = await S.user.id(); const me = await S.user.me(); S.meName = me?.name || ""; }catch(_){}
  }
  if(!S.db){ pintar(); return; }
  const on = (ref, key, map) => ref.onSnapshot(snap => { map(snap); S.ready[key]=true; pintar(); },
    e => { console.warn("db", key, e?.code); S.ready[key]=true; if(e?.code==="revoked"){ S.db=null; } pintar(); });
  on(S.db.doc("config/general"), "config", s => { S.config = {...DEF_CONFIG, ...(s.data()||{})}; });
  on(S.db.doc("config/atencion"), "infoAt", s => { S.infoAt = s.data()||{}; });
  for(const c of ["productos","clientes","transportadores","cotizaciones","ventas","remisiones","ordenes","estudios","prospectos"]){
    on(S.db.collection(c), c, s => { S[c] = s.docs.map(d => ({...d.data(), id:d.id})); });
  }
  setTimeout(()=>{ ["config","productos"].forEach(k=>S.ready[k]=true); pintar(); }, 8000);
}

async function guardar(col, id, data){
  if(!S.db) throw {code:"unavailable"};
  await S.db.collection(col).doc(id).set(data);
}
async function borrar(col, id){ await S.db.collection(col).doc(id).delete(); }

