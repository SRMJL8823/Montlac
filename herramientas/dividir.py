#!/usr/bin/env python3
"""Divide index.html (la página publicada) en archivos fuente dentro de src/.

Uso:  python3 herramientas/dividir.py [index.html]

Se usa una sola vez, o cuando alguien publica cambios directamente en la
plataforma y hay que traerlos al repositorio. Después se edita src/ y se
reconstruye con herramientas/construir.py.
"""
import os, re, sys, base64

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGEN = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, "index.html")
SRC = os.path.join(RAIZ, "src"); JS = os.path.join(SRC, "js"); REC = os.path.join(RAIZ, "recursos")

def escribir(ruta, texto):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "w", encoding="utf-8", newline="") as f: f.write(texto)

s = open(ORIGEN, encoding="utf-8", newline="").read()

# 1. Bloques del documento: cabecera (con el primer <style> del esqueleto y los <script> de librerías),
#    hoja de estilos de la plataforma, cuerpo, script principal y cierre.
estilos = [m.start() for m in re.finditer(r"<style>", s)][1]
estilos_fin = s.index("</style>", estilos)
script = s.rindex("<script>"); script_fin = s.rindex("</script>")
escribir(os.path.join(SRC, "00-cabecera.html"), s[:estilos + len("<style>")])
escribir(os.path.join(SRC, "estilos.css"), s[estilos + len("<style>"):estilos_fin])
escribir(os.path.join(SRC, "01-cuerpo.html"), s[estilos_fin:script + len("<script>")])
escribir(os.path.join(SRC, "99-cierre.html"), s[script_fin:])
js = s[script + len("<script>"):script_fin]

# 2. Recursos embebidos (logos en base64 y fuentes para los PDF): todas las líneas
#    hasta "use strict".
corte = js.index('"use strict";')
recursos, app = js[:corte], js[corte:]
escribir(os.path.join(SRC, "recursos.js"), recursos)

# 3. Código de la aplicación, partido por sus encabezados de sección.
cortes = [0] + [m.start() for m in re.finditer(r"^/\* (?:-{20,}|={20,})", app, re.M) if m.start() > 0]
for f in (os.listdir(JS) if os.path.isdir(JS) else []): os.remove(os.path.join(JS, f))
orden = []
for i, ini in enumerate(cortes):
    trozo = app[ini:(cortes[i + 1] if i + 1 < len(cortes) else len(app))]
    m = re.search(r"^/\* [-=]+\s*\n?\s*([^\n*]+)", trozo, re.M)
    titulo = (m.group(1) if m else "inicio").split("·")[0].strip().lower()
    titulo = titulo.translate(str.maketrans("áéíóúñ", "aeioun"))
    titulo = re.sub(r"[^a-z0-9]+", "-", titulo).strip("-")[:30] or "seccion"
    nombre = f"{i:02d}-{titulo}.js"; orden.append(nombre)
    escribir(os.path.join(JS, nombre), trozo)
escribir(os.path.join(JS, "orden.txt"), "\n".join(orden) + "\n")

# 4. Copia de los logos y fuentes como archivos normales, para verlos o reutilizarlos.
os.makedirs(REC, exist_ok=True)
for m in re.finditer(r'^const ([A-Z_0-9]+) = "(?:data:image/(png|jpeg);base64,)?([A-Za-z0-9+/=]{200,})";', recursos, re.M):
    nombre, tipo, datos = m.groups()
    ext = {"png": "png", "jpeg": "jpg"}.get(tipo, "ttf")
    with open(os.path.join(REC, f"{nombre.lower()}.{ext}"), "wb") as f: f.write(base64.b64decode(datos))

print(f"src/ listo: {len(orden)} módulos JS")
print("\n".join("  " + o for o in orden))
