# Plataforma Montlac

Plataforma comercial de Montlac Cap, publicada como artifact de Claude: https://claude.ai/artifact/Ld6ehinxZ2WHuiQU56J9hw

| Ruta | Qué es |
|---|---|
| `index.html` | La página tal como está publicada: un solo archivo, listo para republicar |
| `src/` | El mismo código dividido en partes legibles (estilos, 27 módulos JS, recursos) |
| `herramientas/construir.py` | Arma `dist/index.html` desde `src/` |
| `herramientas/dividir.py` | Divide un `index.html` publicado en `src/` |
| `recursos/` | Logos de Montlac y GMI, y fuentes de los PDF |
| `datos/` | Copia de la lista de precios (101 productos) y la configuración |
| `docs/DESARROLLO.md` | Documentación completa del desarrollo |
| `docs/PROMPT_NUEVA_SESION.md` | Texto para continuar en otra sesión de Claude |

```bash
python3 herramientas/construir.py && cmp dist/index.html index.html
```
