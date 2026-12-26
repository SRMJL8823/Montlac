import path from "node:path";
import PDFDocument from "pdfkit";
import { RAIZ } from "./config.js";
import { empresa, esEpoxico, totales } from "./catalogo.js";
import { n0, pesos } from "./util.js";

const AZUL = "#3B3B5A", TINTA = "#25253D", GRIS = "#6A6B82", NIEBLA = "#F2F4F7";
const fecha = iso => String(iso).slice(0, 10).split("-").reverse().join("/");

export function pdfCotizacion(c) {
  return new Promise((ok, mal) => {
    const d = new PDFDocument({ size: "LETTER", margin: 40, bufferPages: true, info: { Title: `Cotización ${c.numero}`, Author: "Montlac" } });
    const partes = []; d.on("data", x => partes.push(x)); d.on("end", () => ok(Buffer.concat(partes))); d.on("error", mal);
    const W = d.page.width, H = d.page.height, FIN = H - 80, emp = empresa(), t = totales(c);
    const franja = (y, h) => d.rect(0, y, W, h).fill(d.linearGradient(0, y, W, y).stop(0, AZUL).stop(0.52, "#03FFFF").stop(1, "#54EE23"));

    franja(0, 6);
    d.image(path.join(RAIZ, "recursos/logo.png"), 40, 26, { width: 170 });
    d.font("Helvetica-Bold").fontSize(16).fillColor(AZUL).text("COTIZACIÓN", 300, 28, { width: W - 340, align: "right" });
    d.fontSize(12).fillColor(TINTA).text(c.numero, 300, 48, { width: W - 340, align: "right" });
    d.font("Helvetica").fontSize(8.5).fillColor(GRIS).text(`${emp.empresa} · NIT ${emp.nit}`, 40, 72)
      .text(`Fecha ${fecha(c.fecha)} · Válida por ${c.validez} días`, 300, 66, { width: W - 340, align: "right" });

    const cl = c.cliente;
    d.roundedRect(40, 92, W - 80, 62, 5).fill(NIEBLA);
    const dato = (k, v, x, y) => { d.font("Helvetica").fontSize(8).fillColor(GRIS).text(k, x, y); d.fontSize(9).fillColor(TINTA).text(String(v || "—"), x + 52, y - 1, { width: 195, height: 11, ellipsis: true, lineBreak: false }); };
    dato("Cliente", cl.nombre, 52, 103); dato("NIT", cl.nit, 52, 119); dato("Contacto", cl.contacto, 52, 135);
    dato("Teléfono", cl.telefono, 320, 103); dato("Correo", cl.email, 320, 119); dato("Ciudad", cl.ciudad, 320, 135);

    const cols = [["Producto", 40, 175], ["Presentación", 220, 118], ["Cant.", 340, 40, 1], ["Precio unit.", 385, 72, 1], ["Desc.", 460, 32, 1], ["Total", 495, 77, 1]];
    let y = 172;
    const cabeza = () => { d.rect(40, y, W - 80, 20).fill(AZUL); d.font("Helvetica-Bold").fontSize(8).fillColor("#FFFFFF");
      for (const [t2, x, w, r] of cols) d.text(t2, x + 4, y + 6, { width: w - 8, align: r ? "right" : "left", lineBreak: false }); y += 20; };
    const espacio = h => { if (y + h > FIN) { d.addPage(); franja(0, 6); y = 40; return true; } return false; };
    cabeza();
    c.items.forEach((it, i) => {
      const v = [it.descripcion, it.presentacion, String(it.cantidad), pesos(it.precio), n0(it.desc) ? `${it.desc}%` : "—", pesos(n0(it.cantidad) * n0(it.precio) * (1 - n0(it.desc) / 100))];
      d.font("Helvetica").fontSize(8.5);
      const h = Math.max(...v.map((s, k) => d.heightOfString(s, { width: cols[k][2] - 8 }))) + 10;
      if (espacio(h)) { cabeza(); d.font("Helvetica").fontSize(8.5); }
      if (i % 2) d.rect(40, y, W - 80, h).fill(NIEBLA);
      d.fillColor(TINTA); v.forEach((s, k) => d.text(s, cols[k][1] + 4, y + 5, { width: cols[k][2] - 8, align: cols[k][3] ? "right" : "left" }));
      y += h;
    });
    espacio(100); y += 12;
    const fila = (k, v, fuerte) => { d.font(fuerte ? "Helvetica-Bold" : "Helvetica").fontSize(fuerte ? 12 : 9).fillColor(fuerte ? AZUL : TINTA).text(k, 360, y, { width: 90 }).text(v, 450, y, { width: 118, align: "right" }); y += fuerte ? 20 : 15; };
    fila("Subtotal", pesos(t.bruto)); if (t.desc) fila("Descuento", `- ${pesos(t.desc)}`);
    fila(`IVA ${t.ivaPct}%`, pesos(t.iva)); fila("Total", pesos(t.total), true);

    const notas = [`Forma de pago: ${c.formaPago || "Contado"}.`, emp.terminos, c.items.some(esEpoxico) ? emp.notaEpoxicos : "", c.observaciones].filter(Boolean).join("\n");
    d.font("Helvetica").fontSize(8.5);
    espacio(d.heightOfString(notas, { width: W - 80 }) + 10);
    d.fillColor(GRIS).text(notas, 40, y + 8, { width: W - 80 });

    const { count } = d.bufferedPageRange();
    for (let i = 0; i < count; i++) {
      d.switchToPage(i); d.page.margins.bottom = 0; franja(H - 8, 8);
      d.font("Helvetica").fontSize(8).fillColor(GRIS).text([emp.email, "www.montlac.com", emp.telefono].filter(Boolean).join("   ·   "), 40, H - 36, { lineBreak: false })
        .text(`Página ${i + 1} de ${count}`, W - 140, H - 36, { width: 100, align: "right", lineBreak: false });
    }
    d.end();
  });
}
