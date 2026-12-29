# Texto para iniciar otra sesión de Claude

Copia esto en una sesión nueva de Claude Code con el repositorio `SRMJL8823/Montlac` conectado:

---

Trabajo en la **Plataforma Montlac**, la plataforma comercial de Montlac Cap. Está publicada como artifact de Claude en https://claude.ai/artifact/Ld6ehinxZ2WHuiQU56J9hw (slug `9ee7e468-679c-4146-8a92-6208bc1b4a1e`). El código está en el repositorio `SRMJL8823/Montlac`, rama `claude/pensive-allen-432kxv`.

Antes de cambiar algo:

1. Lee `docs/DESARROLLO.md` completo. Tiene la arquitectura, los datos, las reglas de negocio, la identidad visual y los pendientes.
2. Compara la versión publicada del artifact con `index.html`. Si alguien publicó cambios, tráelos con `read_file` y `python3 herramientas/dividir.py`.
3. Edita los archivos de `src/` y arma la página con `python3 herramientas/construir.py`.
4. Prueba con Playwright y una base de datos simulada.
5. Republica en el **mismo enlace**, nunca en uno nuevo, porque ahí están los datos de clientes, ventas, cartera y conversaciones.

Lo que quiero ahora: [describe aquí el cambio o la nueva estructura]

---

Si quieres **reestructurar desde cero** (por ejemplo, separar Atención en otra aplicación o pasar a React), pide que se conserve el mismo slug, o que primero se copien los datos de la base actual a la nueva. Un artifact nuevo empieza con la base vacía.
