import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { docs, transaccion } from "./db.js";
import { n0 } from "./util.js";

const COLECCIONES = ["productos", "clientes", "config"];
const SECRETOS = { productos: ["costo", "historial"], clientes: ["notas"] };   // no hacen falta para atender ni cotizar

/** Acepta { productos: [...], clientes: [...], config: [...] }; cada fila es {id, data} o el documento con su id. */
export function importar(datos) {
  const cuenta = {};
  transaccion(() => {
    for (const col of COLECCIONES) {
      const filas = datos[col]; if (!filas) continue;
      const lista = Array.isArray(filas) ? filas : Object.entries(filas).map(([id, data]) => ({ id, data }));
      for (const f of lista) {
        const id = String(f.id ?? f.data?.id ?? ""), d = { ...(f.data ?? f) };
        if (!id) throw new Error(`Hay una fila de "${col}" sin id.`);
        if (col === "productos" && (!d.categoria || !(n0(d.precio) >= 0))) throw new Error(`Producto ${id}: falta la categoría o el precio no es válido.`);
        for (const k of SECRETOS[col] || []) delete d[k];
        docs.set(col, id, d);
      }
      cuenta[col] = lista.length;
    }
    if (!Object.keys(cuenta).length) throw new Error("El archivo no trae productos, clientes ni config.");
  });
  return cuenta;
}

/** Convierte el texto de un archivo en colecciones. Un .jsonl trae una sola: la del nombre del archivo. */
export function leerArchivo(nombre, texto) {
  const col = COLECCIONES.find(c => path.basename(nombre).toLowerCase().startsWith(c));
  if (/\.jsonl$/i.test(nombre)) {
    if (!col) throw new Error("El nombre del .jsonl debe empezar por productos, clientes o config.");
    return { [col]: texto.split("\n").filter(l => l.trim()).map(l => JSON.parse(l)) };
  }
  const d = JSON.parse(texto);
  return Array.isArray(d) && col ? { [col]: d } : d;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const archivos = process.argv.slice(2);
  if (!archivos.length) { console.error("Uso: npm run importar -- productos.jsonl clientes.jsonl config.jsonl"); process.exit(1); }
  for (const a of archivos) console.log(a, importar(leerArchivo(a, fs.readFileSync(a, "utf8"))));
}
