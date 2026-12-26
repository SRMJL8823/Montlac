import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { config } from "./config.js";
import { ahora } from "./util.js";

fs.mkdirSync(config.datosDir, { recursive: true });
export const db = new DatabaseSync(process.env.DB_ARCHIVO || path.join(config.datosDir, "montlac.db"));

db.exec(`
PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
-- Documentos con la misma forma que la base de la Plataforma Montlac
-- (productos, clientes, config, cotizaciones) más prospectos, tareas y sistema.
CREATE TABLE IF NOT EXISTS docs(
  col TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, actualizado TEXT NOT NULL, PRIMARY KEY(col,id));
CREATE TABLE IF NOT EXISTS conversaciones(
  id INTEGER PRIMARY KEY, canal TEXT NOT NULL, externo TEXT NOT NULL, alterno TEXT NOT NULL DEFAULT '',
  nombre TEXT NOT NULL DEFAULT '', telefono TEXT NOT NULL DEFAULT '',
  modo TEXT NOT NULL DEFAULT 'agente', prospecto TEXT NOT NULL,
  ultimo_cliente TEXT, ultimo TEXT, atendido INTEGER NOT NULL DEFAULT 0, crm INTEGER NOT NULL DEFAULT 0,
  UNIQUE(canal, externo));
CREATE TABLE IF NOT EXISTS mensajes(
  id INTEGER PRIMARY KEY, conv INTEGER NOT NULL REFERENCES conversaciones(id), canal TEXT NOT NULL,
  externo TEXT, autor TEXT NOT NULL, texto TEXT NOT NULL, estado TEXT NOT NULL DEFAULT '', creado TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS mensajes_externo ON mensajes(canal, externo) WHERE externo IS NOT NULL;
CREATE INDEX IF NOT EXISTS mensajes_conv ON mensajes(conv, id);
`);

const sel = db.prepare("SELECT data FROM docs WHERE col=? AND id=?");
const todos = db.prepare("SELECT id, data FROM docs WHERE col=?");
const pon = db.prepare(`INSERT INTO docs(col,id,data,actualizado) VALUES(?,?,?,?)
  ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, actualizado=excluded.actualizado`);

export const docs = {
  get(col, id) { const r = sel.get(col, id); return r ? { ...JSON.parse(r.data), id } : null; },
  list(col) { return todos.all(col).map(r => ({ ...JSON.parse(r.data), id: r.id })); },
  set(col, id, data) { const { id: _, ...d } = data; pon.run(col, id, JSON.stringify(d), ahora()); return { ...d, id }; },
};

export function transaccion(fn) {
  db.exec("BEGIN IMMEDIATE");
  try { const r = fn(); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; }
}
