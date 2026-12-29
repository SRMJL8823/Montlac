#!/usr/bin/env python3
"""Arma la página única de la plataforma a partir de src/.

Uso:  python3 herramientas/construir.py [salida]      (por defecto dist/index.html)

El resultado es un solo archivo HTML (estilos, código, logos y fuentes dentro),
que es lo que se publica como artifact de Claude. Revisa la sintaxis del
JavaScript con Node si está instalado.
"""
import os, sys, hashlib, shutil, subprocess, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(RAIZ, "src"); JS = os.path.join(SRC, "js")
SALIDA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, "dist", "index.html")

def leer(*p): return open(os.path.join(*p), encoding="utf-8", newline="").read()

orden = [l.strip() for l in leer(JS, "orden.txt").splitlines() if l.strip()]
codigo = leer(SRC, "recursos.js") + "".join(leer(JS, n) for n in orden)
pagina = leer(SRC, "00-cabecera.html") + leer(SRC, "estilos.css") + leer(SRC, "01-cuerpo.html") + codigo + leer(SRC, "99-cierre.html")

if shutil.which("node"):
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as t:
        t.write("new Function(" + __import__("json").dumps(codigo) + ");")
    r = subprocess.run(["node", t.name], capture_output=True, text=True); os.unlink(t.name)
    if r.returncode: sys.exit("Error de sintaxis en el JavaScript:\n" + r.stderr[-2000:])

os.makedirs(os.path.dirname(os.path.abspath(SALIDA)), exist_ok=True)
with open(SALIDA, "w", encoding="utf-8", newline="") as f: f.write(pagina)
print(f"{SALIDA}  {len(pagina.encode())} bytes  sha256 {hashlib.sha256(pagina.encode()).hexdigest()[:16]}")
