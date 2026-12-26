// Simulador: conversa con los agentes desde la terminal, sin conectar ninguna red social.
process.env.DB_ARCHIVO ||= "datos/simulador.db";
import fs from "node:fs";
import readline from "node:readline/promises";
fs.mkdirSync("datos", { recursive: true });
const { importar, leerArchivo } = await import("./importar.js");
const { recibir, conversacion, anotarSalida, estadoMensaje, prospecto, ponerModo } = await import("./crm.js");
const { atender } = await import("./agentes/atencion.js");
const { actualizarFicha } = await import("./agentes/crm.js");
const { productosActivos } = await import("./catalogo.js");

for (const a of process.argv.slice(2)) console.log(a, importar(leerArchivo(a, fs.readFileSync(a, "utf8"))));
if (!productosActivos().length) console.log("Catálogo vacío. Impórtalo así: npm run chat -- productos.jsonl");
console.log("Escribe como si fueras un cliente. /ficha muestra el CRM, /salir termina.\n");
const externo = `sim-${Date.now()}`, rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let conv, n = 0;
for (;;) {
  const texto = (await rl.question("Cliente: ").catch(() => "/salir")).trim();
  if (texto === "/salir") break;
  if (!texto) continue;
  try {
    if (texto === "/ficha") { if (conv) { await actualizarFicha(conv); console.log(prospecto(conv.prospecto)); } continue; }
    conv = recibir({ canal: "simulador", externo, mensajeId: `${externo}-${n++}`, texto });
    const r = await atender(conv);
    estadoMensaje(anotarSalida(conv, "agente", r.texto), "enviado");
    console.log(`Montlac: ${r.texto}${r.porEnviar.length ? "\n  [se enviaría el PDF]" : ""}${conversacion(conv.id).modo === "humano" ? "\n  [pasó a un asesor]" : ""}\n`);
    ponerModo(conv.id, "agente");
  } catch (e) { console.log(`  [error: ${e.message}]`); }
}
rl.close();
