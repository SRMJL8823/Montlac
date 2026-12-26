# Agentes de Montlac

Servicio que atiende a los clientes por WhatsApp, Instagram y TikTok, prepara cotizaciones y mantiene el CRM.

| Agente | Qué hace | Código |
|---|---|---|
| Atención | Conversa, orienta sobre el catálogo, pide cotizaciones, registra aceptaciones y entrega el chat a un asesor cuando hace falta | `src/agentes/atencion.js` |
| Cotizador | Elige productos y cantidades (convierte m² con el rendimiento) y crea la cotización en PDF | `src/agentes/cotizador.js` |
| CRM | Llena la ficha del prospecto, su etapa, temperatura y próximo seguimiento | `src/agentes/crm.js` |

Reglas que cumple el código, no el modelo:

- Precios, IVA y totales salen del catálogo. Ningún agente puede dar descuentos.
- El precio especial de un cliente aplica solo si escribe desde su número de WhatsApp registrado.
- Por defecto **una persona revisa y envía cada cotización**. En modo automático salen solas las de contado, sin epóxicos y dentro del tope.
- Ganar o perder una venta, y todo dato que corrija una persona, no lo cambia el agente.
- Si el agente falla o llega a 40 respuestas en 24 horas, el chat pasa a un asesor con una tarea.

## 1. Probar sin conectar redes

Requiere Node 22.13 o superior.

```bash
cd agentes && npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm test                              # no usa internet ni gasta
npm run chat -- productos.jsonl       # conversa como cliente; cada mensaje consume la API
```

## 2. Poner en marcha

Necesita un servidor siempre encendido, con https y **disco persistente** (por ejemplo, un VPS).

1. Copia `.env.example` como `.env` y complétalo. Como mínimo: `ANTHROPIC_API_KEY`, `URL_PUBLICA` y `PANEL_CLAVE` (larga).
2. Completa las líneas POR COMPLETAR de `conocimiento.md`: horarios, envíos, pagos, garantía.
3. Importa los datos: `npm run importar -- productos.jsonl clientes.jsonl config.jsonl`, o desde el panel.
4. `npm start`, con un administrador de procesos que lo reinicie (systemd, pm2). Ejecuta una sola instancia.
5. Abre `URL_PUBLICA` y entra con `PANEL_USUARIO` y `PANEL_CLAVE`.

Copia de seguridad: la carpeta `datos/`. Contiene datos de clientes: no la compartas ni la subas al repositorio.

## 3. Conectar los canales

Los menús de Meta y TikTok cambian; si un nombre no coincide, manda la documentación de cada plataforma.

### WhatsApp (Cloud API)
1. En developers.facebook.com crea una app de tipo Negocios y agrega WhatsApp. Registra el número.
2. Crea un usuario del sistema con token permanente y permisos `whatsapp_business_messaging` y `whatsapp_business_management` → `WHATSAPP_TOKEN`.
3. Copia el identificador del número → `WHATSAPP_PHONE_ID`, y la clave secreta de la app → `WHATSAPP_APP_SECRET`.
4. Webhook: `URL_PUBLICA/webhooks/whatsapp`, con el mismo valor de `META_VERIFY_TOKEN`. Suscribe `messages` (y `smb_message_echoes` si el número también se usa en la app de WhatsApp Business).

### Instagram
1. La cuenta debe ser profesional. En la app de Meta agrega Instagram con inicio de sesión de Instagram.
2. Genera el token con `instagram_business_basic` e `instagram_business_manage_messages` → `INSTAGRAM_TOKEN`. El servicio lo renueva solo.
3. `INSTAGRAM_CUENTA_ID` y la clave secreta de la app de **Instagram** → `INSTAGRAM_APP_SECRET`.
4. Webhook: `URL_PUBLICA/webhooks/instagram`; suscribe `messages` y `message_echoes`. Para atender al público la app necesita acceso avanzado (revisión de Meta).

### TikTok
1. La cuenta debe ser Business y TikTok debe aprobar el acceso a Business Messaging en business-api.tiktok.com. Sin esa aprobación no hay mensajes por API.
2. Completa las variables `TIKTOK_*`. El token se renueva solo.
3. Webhook: `URL_PUBLICA/webhooks/tiktok`.

> El formato de firma y de los eventos de TikTok no se pudo contrastar con su documentación oficial. Al conectarlo, envía un mensaje de prueba: si el registro muestra "firma inválida" o "evento sin conversation_id", se ajusta `src/canales/tiktok.js`.

## Límites

- Después del último mensaje del cliente se puede responder durante 24 horas (WhatsApp, Instagram) o 48 (TikTok). No hay mensajes proactivos: los seguimientos quedan como tareas.
- No escucha notas de voz ni ve imágenes: pide que lo escriban o llama a un asesor.
- Atiende mensajes directos, no comentarios públicos.
- No se sincroniza solo con la Plataforma Montlac: si cambian precios o clientes allá, vuelve a importar. Las cotizaciones de aquí usan el prefijo `CW-`.
- `claude-opus-5-6` exige que la organización de Anthropic permita retención de datos de 30 días. `MODELO` cambia el modelo.
