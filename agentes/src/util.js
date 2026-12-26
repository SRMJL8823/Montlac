import { config } from "./config.js";

export const n0 = v => Number(v) || 0;
export const norm = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const pesos = v => "$ " + new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(Math.round(n0(v)));
export const hoy = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: config.zona }).format(d);
export const ahora = () => new Date().toISOString();
export const uid = p => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
/** Últimos 10 dígitos: iguala "+57 310…", "57310…" y "310…". Vacío si no parece un celular. */
export const telefono10 = t => { const d = String(t ?? "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : ""; };

/** Parte un texto en trozos que respetan el límite del canal, cortando en saltos de línea o espacios. */
export function partir(texto, max, medir = s => s.length) {
  const trozos = [];
  let resto = String(texto).trim();
  while (medir(resto) > max) {
    let corte = Math.min(resto.length, max);
    while (medir(resto.slice(0, corte)) > max) corte -= 20;
    const pedazo = resto.slice(0, corte);
    const en = Math.max(pedazo.lastIndexOf("\n"), pedazo.lastIndexOf(" "));
    if (en > corte / 2) corte = en;
    trozos.push(resto.slice(0, corte).trim());
    resto = resto.slice(corte).trim();
  }
  if (resto) trozos.push(resto);
  return trozos;
}
