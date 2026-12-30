# Plataforma Montlac — documentación del desarrollo

Estado al 29 de diciembre de 2026. Versión publicada `1798304360-7bfe`, idéntica a `index.html` de este repositorio.

## 1. Qué es

Es la plataforma comercial de **Montlac Cap** (Industrias químicas, NIT 901992856-1, Info@montlac.com), distribuidora de productos para construcción en Colombia. Vende tres marcas:

| Marca | Papel | Productos en la base |
|---|---|---|
| **GMI** | Marca de producto de Montlac: impermeabilizantes, morteros, estucos y epóxicos | 33 |
| **Montlac** | Pinturas base agua: Vinilo Tipo 1, 2 y 3, y Fachada | 14 |
| **GOMOCOL** | Línea distribuida: impermeabilizantes, mantos asfálticos y accesorios | 54 |

En la plataforma se hace todo el ciclo comercial:

- **Atención y CRM:** conversaciones de WhatsApp, Instagram y TikTok con respuestas que prepara Claude, prospectos y seguimientos.
- **Documentos comerciales:** cotizaciones, ventas, remisiones con firma de recibido y órdenes de compra.
- **Cartera y crédito:** cartera por edades y estudio de crédito.
- **Precios y fichas:** lista de precios por marca, precios por cliente, clientes con RUT y transportadores.

## 2. Dónde vive

| Elemento | Valor |
|---|---|
| Enlace | https://claude.ai/artifact/Ld6ehinxZ2WHuiQU56J9hw |
| Slug del artifact | `9ee7e468-679c-4146-8a92-6208bc1b4a1e` |
| Tipo | Artifact de Claude, una página HTML única con estilos, código, logos y fuentes dentro |
| Contrato del runtime | `0.2.96` |
| Compartido | Solo el dueño (`owner`), con invitados de fuera de la organización |
| Repositorio | `SRMJL8823/Montlac`, rama `claude/pensive-allen-432kxv` |

Los datos **no están en el HTML**. Viven en la base de datos del artifact (capacidad `db`) y se conservan al republicar en el mismo enlace. **Publicar en un artifact nuevo empieza con la base vacía.**

## 3. Capacidades declaradas

```json
{
  "db": {},
  "user": { "scopes": ["profile"] },
  "downloads": true,
  "assets": {},
  "sample": { "images": true },
  "mcp": { "servers": [ { "server": "Gmail", "tools": ["send_message"] } ] }
}
```

| Capacidad | Para qué se usa |
|---|---|
| `db` | Todos los datos. Las reglas son las predeterminadas: escribe quien tiene permiso de Colaborador o superior. |
| `user` | Nombre de quien usa la plataforma, para el saludo y «Elaborado por» en los PDF. Se guarda el id, nunca el nombre. |
| `downloads` | Descargar los PDF y el CSV de cartera. |
| `assets` | Archivos adjuntos: RUT, Cámara de Comercio, estados financieros, órdenes de compra y soportes. Solo pueden subir los Editores. |
| `sample` | Claude dentro de la página: leer RUT, órdenes de compra y estados financieros, redactar el concepto de crédito y preparar respuestas de atención. Usa la cuenta de quien presiona el botón. |
| `mcp` Gmail `send_message` | Enviar ofertas y documentos con el PDF adjunto desde el Gmail de quien usa la plataforma. |

## 4. Arquitectura del código

Es JavaScript sin framework ni paso de compilación. Hay un estado global `S`, una función `pintar()` que vuelve a dibujar la vista activa con plantillas de texto, y un registro `CABLES[pestaña]` que conecta los eventos después de cada dibujo. Cada colección se escucha con `onSnapshot` y, cuando cambia, se redibuja la vista.

### Librerías externas (cdnjs)

- jsPDF 2.5.1 y jspdf-autotable 3.8.2 para los PDF.
- pdf.js 3.11.174 para leer el texto de los PDF y pasar a imagen los escaneados. Se carga `pdf.worker.min.js` como script para que funcione sin un worker aparte.
- Google Fonts: Montserrat, Open Sans e IBM Plex Mono. En los PDF van incrustadas subconjuntos de Montserrat y Open Sans.

### Archivos fuente (`src/`)

`herramientas/construir.py` concatena estas piezas en este orden y produce `dist/index.html`:

| Archivo | Contenido |
|---|---|
| `00-cabecera.html` | Esqueleto, `<title>`, metadatos y `<script>` de librerías |
| `estilos.css` | Toda la hoja de estilos (tokens de color de la marca, modo claro y oscuro) |
| `01-cuerpo.html` | `<div id="app">` y apertura del script |
| `recursos.js` | Logos en base64 (`GMI_*`, `MTL_*`) y fuentes para PDF (`F_*`) |
| `js/00…26-*.js` | Módulos de la aplicación (tabla siguiente) |
| `99-cierre.html` | Cierre del documento |

| Módulo | Qué hace |
|---|---|
| 00, 01 | `"use strict"`, `DEF_CONFIG` y `TIPOS` (cot, ven, rem, oc con prefijos COT, FV, REM, OC y estados) |
| 02 | Utilidades: formato de pesos, fechas, `esc()`, toasts y mensajes de error |
| 03 | Arranque: capacidades y suscripciones a la base |
| 04 | Modelo: numeración consecutiva, totales con IVA, saldo y estado de pago |
| 05 | Render: pestañas y encabezado con el isologo de Montlac |
| 06 | Inicio: panel con indicadores |
| 07, 08 | Listas y editor genérico de cotizaciones, ventas, remisiones y órdenes de compra |
| 09 | Cartera por edades, abonos y CSV |
| 10 | Lista de precios: marcas, precio de contado y de crédito, margen, historial, ajuste masivo y familias GMI |
| 11 | Clientes y transportadores, con el recuadro de RUT |
| 12 | Empresa: datos, parámetros de crédito y guía del correo de ofertas |
| 13 | PDF: membrete de Montlac, degradado de marca, pie con el sello «GMI · una marca de Montlac» |
| 14–18 | Estudio de crédito: documentos, indicadores, puntaje, cupo, decisión, lectura con Claude e informe PDF |
| 19, 20 | Precios por cliente (especiales, descuento general y productos exclusivos) |
| 21 | Documentos del cliente y RUT |
| 22 | Lectura de documentos con Claude (OC del cliente, remisiones) |
| 23 | Firma de recepción en pantalla con código SHA-256 |
| 24 | Correo por Gmail (HTML de la oferta y adjuntos) |
| 25 | Atención y CRM: prospectos, conversaciones, respuestas con Claude y cotización desde el chat |
| 26 | Instructivo para el equipo y recuperación del estado al republicar (`claude.hot`) |
| 27 | Copias de seguridad: descarga un JSON (`formato: plataforma-montlac-respaldo`) y lo restaura sin borrar nada |

Los nombres de los módulos salen de los comentarios de sección del código. Algunos se repiten o son genéricos, como 15-vista y 16-logica, que pertenecen a crédito.

## 5. Datos (colecciones de la base)

| Colección | Documento | Campos principales |
|---|---|---|
| `config/general` | Empresa | `empresa, actividad, nit, email, telefono, direccion, ciudad, iva (19), validezDias (15), terminos, notaEpoxicos, proveedor*, cred* (parámetros de crédito), familias {categoría→familia GMI}` |
| `config/atencion` | Información para responder | `horario, direccion, pagos, envios, garantia, usos…`. Lo que falte aquí, Claude no lo inventa. |
| `productos` | Una presentación | `marca (GMI/Montlac/GOMOCOL), categoria, linea, presentacion, unidadesEmpaque, rendimiento, costo, precio (contado), precioCredito, precioLista, creditoLista, precioAnterior, costoAnterior, historial[], orden, activo` |
| `clientes` | Cliente | `nombre, nit, contacto, cargo, telefono, email, direccion, ciudad, plazo (≤45), cupo, credito, descuento, listaPrecios {productoId→precio}, productos [exclusivos], notas` |
| `transportadores` | Transportador | `empresa, nit, conductor, cedula, telefono, placa, vehiculo, ciudad` |
| `cotizaciones` | COT-0001… | `numero, fecha, clienteId, cliente{…}, items[{productoId, descripcion, presentacion, cantidad, precio, desc, precioOC?}], validez, estado, envios[], adjuntos[], prospectoId?` |
| `ventas` | FV-0001… | Lo de cotización, más `formaPago, plazo, vence, factura, ordenCliente, cotizacionId, abonos[]` |
| `remisiones` | REM-0001… | `ventaId, transporte{…}, direccionEntrega, guia, flete, estado, recepcion{nombre, cc, cargo, email, fechaHora, items[{i, recibida, novedad}], firma (PNG base64), hash}, anulaciones[]` |
| `ordenes` | OC-0001… | `proveedor{…}, entrega, lugarEntrega, condiciones, items a costo` |
| `estudios` | id = clienteId | `docs[{id (asset), tipo, nombre, mime, cargado}], rut{…}, camara{…}, eeff{act, ant}, decision{estado, cupo, plazo, comentario, revision, historial}, ia{concepto, notas}, resultado{score, cat, cupoSugerido}` |
| `prospectos` | Conversación | `canal, nombre, usuario, telefono, empresa, nit, email, ciudad, proyecto, m2, tipoCliente, etapa, temperatura, resumen, mensajes[{id, de, texto, fecha}], tareas[], manual{}, clienteId, atendido` |

`datos/productos.json` y `datos/config.json` son una copia de la lista de precios (101 productos) y de la configuración al 29/12/2026. **Los clientes, ventas, cartera y conversaciones no están en el repositorio**, porque son datos personales y comerciales. Siguen en la base del artifact.

## 6. Reglas de negocio

- **Precios:** van antes de IVA (19 %), en pesos completos. Los precios con punto o coma, como «$216,540», son 216.540, no decimales.
- **Precio que se aplica:** primero el precio especial del cliente, luego la lista con el descuento general del cliente, y si no hay ninguno, la lista. Las ventas a crédito usan `precioCredito` cuando existe, y al cambiar la forma de pago se recalculan.
- **Costos:** el costo GOMOCOL es el precio ferretero menos 15 %, con su nota en el historial. Las pinturas Montlac no tienen costo cargado y aparecen como «Sin costo».
- **Familias GMI** (manual, sección 15): Ocean Seal, Latex Bonding, Mortar Masonry, Roket Elastik, Stucco Agent y Gator Mastik, cada una con su color. La asignación inicial fue GMLATEX → Latex, GMMORTAR → Mortar y Estucos → Stucco. Las demás quedaron sin familia y se cambian desde Lista de precios.
- **Crédito:** es opcional. El plazo **nunca pasa de 45 días** en ninguna parte.
  - Cupo base: el menor entre 10 % del patrimonio, 20 % del capital de trabajo y 30 % de las ventas de un mes.
  - Calificación por puntaje: A (75 o más) 100 % del cupo a 45 días; B (60 o más) 70 % a 30 días; C (45 o más) 40 % a 15 días; D solo contado.
  - La mora interna resta puntos: más de 60 días −20, más de 30 días −10, cualquier mora −4.
- **Epóxicos:** se ofertan según el día y la TRM, y la nota aparece en cotizaciones y respuestas.
- **Numeración:** consecutiva por tipo (máximo existente + 1).
- **Remisión firmada:** queda «Entregada», con código de verificación SHA-256. Es una firma electrónica simple, no una firma digital certificada.
- **Oferta enviada:** pasa de «Borrador» a «Enviada» y queda registrado a quién y cuándo se envió.

## 7. Identidad visual

Sigue el *Manual de identidad corporativa Montlac* (edición 01 · 2026):

- **Colores:** Azul Medianoche `#3B3B5A`, Cian Luz `#03FFFF`, Verde Impulso `#54EE23`, Tinta `#25253D` y Niebla `#F2F4F7`. El degradado va a 45°: medianoche 0 %, cian 52 %, verde 100 %. El cian y el verde aparecen solo en degradado.
- **Tipografía:** Montserrat para títulos y etiquetas, Open Sans para textos.
- **Uso del logo:** isologo negativo sobre medianoche en el encabezado, isologo a color en los PDF y en la firma de correo a 140 px.
- **GMI:** aparece como marca de producto con el sello «una marca de Montlac».
- **Archivos:** los logos y fuentes están en `recursos/` (copias de lo que hay en `src/recursos.js`).

## 8. Correo

- **Cuenta de Montlac:** el correo de montlac.com está en **Hostinger** (plan Starter Business, 1 cuenta: `info@montlac.com`). `sebastian@montlac.com` no existe; por decisión del usuario se usa `info@montlac.com`.
- **Cómo se envía:** la página envía con el conector **Gmail** de quien la usa (`send_message`), con copia a `info@montlac.com`. Hostinger no permite enviar desde la página.
- **Remitente:** para que llegue como info@montlac.com, se configura «Enviar como» en Gmail con `smtp.hostinger.com:465` SSL. La guía está en Empresa → Correo de ofertas.
- Hasta el 29/12/2026 no se había hecho un envío real.

## 9. Cómo trabajar con este repositorio

```bash
python3 herramientas/construir.py          # arma dist/index.html desde src/ y revisa la sintaxis
cmp dist/index.html index.html             # sin cambios en src/, debe salir idéntico
python3 herramientas/dividir.py index.html # trae a src/ una versión publicada desde la plataforma
```

Para publicar desde una sesión de Claude:

1. Construye `dist/index.html`.
2. Lee la versión viva del artifact (`get_artifact` o `list_files`). Si cambió, tráela con `read_file` y `dividir.py` antes de editar, para no borrar el trabajo de otros.
3. Republica en el **mismo slug** con `publish_files` (`as: index.html`), con `base_version` igual a la versión viva y `shared_live` igual al valor `read` que devuelva `get_artifact`.
4. No pases `capabilities`, para conservar las declaradas. Si las cambias, declara el conjunto completo de la sección 3.
5. Prueba con Playwright y una base simulada antes de publicar. Así se probó cada versión.

## 10. Historia de lo que se pidió

1. Sistema de cotización, ventas, remisiones, órdenes de compra, control de remisiones y cartera con la lista GMI, precios editables, contactos y transportadores.
2. Estudio de crédito con RUT, Cámara de Comercio y estados financieros; cupo opcional y plazo máximo de 45 días.
3. Lectura de OC y remisiones, firma de recepción, envío al correo del cliente y precios y productos por cliente.
4. Rediseño completo con el manual de identidad Montlac.
5. Productos Montlac (pinturas base agua) y lista GOMOCOL 2026 con precio crédito.
6. Costos GOMOCOL (ferretero −15 %).
7. RUT más visible y envío de ofertas con info@montlac.com.
8. Otra sesión agregó Atención (WhatsApp, Instagram y TikTok), el CRM de prospectos y el Instructivo.

## 11. Pendientes y límites conocidos

- Probar un envío real por Gmail y ver con qué remitente llega.
- Confirmar las familias GMI de Gomoblock, Shield 500 TRP, AcrylPUR y los epóxicos.
- Cargar el costo de las pinturas Montlac.
- Dos filas del PDF original de GMI sin nombre de producto ($18.627 / $33.866 y $30.041 / $54.620) no se cargaron.
- La plataforma no recibe mensajes de redes; se copian a mano.
- No hay inventario ni facturación electrónica: el número de factura se escribe a mano.
- Adjuntar archivos requiere permiso de Editor.
- Las funciones con Claude gastan el uso de la cuenta de quien las usa.
