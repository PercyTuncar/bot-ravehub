# Sistema de Logging — Guía Completa

## Visión general

El bot incluye un sistema de logging estructurado en consola que muestra **cada mensaje** que procesa, con colores, timestamp, tipo, remitente y contenido.

## Archivos relacionados

- `src/utils/logger.js` — utilidad de logging (nuevo)
- `src/handlers/messageHandler.js` — integración (línea 23: `logMessage(m)`)

## Qué se loguea

Cada mensaje que llega al bot (sin importar si es comando o no) se imprime en este formato:

```
────────────────────────────────────────────────────────────
  ✉  NUEVO MENSAJE — 👥 GRUPO        (o 💬 DM, 🤖 BOT)
  🕐 27/04/2026, 14:35:22   📦 Tipo: TEXTO
  👤 Remitente : Carlos (51987654321)
  💬 Grupo     : 120363012345678901 [GRUPO]   (solo en grupos)
  📝 Contenido : ".warn @usuario spam"
  ↩️  Es respuesta a otro mensaje                (solo si es reply)
  🔑 ID msg    : 3EB0ABC123DEF456
────────────────────────────────────────────────────────────
```

### Campos

| Campo | Descripción |
|---|---|
| **NUEVO MENSAJE — [origen]** | Origen: 👥 GRUPO (cualquier grupo), 💬 DM (privado), 🤖 BOT (self) |
| **🕐 timestamp** | Hora local (formato 24h, es_PE) |
| **📦 Tipo** | Clasificación: TEXTO, IMAGEN, VIDEO, AUDIO, STICKER, etc. |
| **👤 Remitente** | Nombre de WhatsApp + JID normalizado (ej: `51987654321`) |
| **💬 Grupo** | JID del grupo (solo si es grupo) |
| **📝 Contenido** | Preview de texto (máx 120 chars) o notación `(sin texto — es IMAGEN)` |
| **↩️  Es respuesta** | Indica si el mensaje cita/respondió otro |
| **🔑 ID msg** | ID único del mensaje en WhatsApp |

### Colores

| Color | Significado |
|---|---|
| Cyan | Mensaje de grupo |
| Verde | Mensaje privado (DM) |
| Magenta | Mensaje del propio bot |
| Amarillo | Contenido/texto |
| Blanco | Datos del remitente |
| Azul | Metadatos (reply) |
| Gris (dim) | Timestamp, separadores, ID |

## Tipos de mensaje detectados

```javascript
TEXTO, TEXTO_EXTENDIDO, IMAGEN, VIDEO, AUDIO, DOCUMENTO,
STICKER, REACCION, UBICACION, CONTACTO, ENCUESTA,
VOTO_ENCUESTA, PROTOCOLO_SISTEMA, MENSAJE_EFIMERO, VER_UNA_VEZ
```

## Personalización

### Desactivar logger en producción

Añade en `.env`:
```env
LOG_MESSAGES=false
```

Modifica `messageHandler.js` (línea 23):

```javascript
if (process.env.LOG_MESSAGES !== 'false') {
  logMessage(m)
}
```

### Guardar logs en archivo

```bash
# Crear carpeta
mkdir logs

# Ejecutar redirigiendo salida
npm start > logs/console.log 2>&1

# O usar timestamp en el nombre
npm start > logs/bot-$(Get-Date -Format "yyyyMMdd-HHmm").log 2>&1
```

**Nota:** Los colores ANSI se guardarán como códigos de escape. Para limpiarlos, modifica `logger.js`:

```javascript
// Dentro de logMessage(), antes de console.log:
const stripAnsi = require('strip-ansi')  // npm install strip-ansi
const cleanLine = stripAnsi(line)
console.log(cleanLine)  // para archivo
```

### Cambiar formato de timestamp

Edita `logger.js` — función `logMessage()`:
```javascript
const timestamp = new Date().toLocaleString('en-US', {
  hour12: true,
  hour: 'numeric', minute: '2-digit', second: '2-digit'
})
```

### Filtrar tipos de mensaje

Si no quieres ver logs de ciertos tipos (ej: STICKER, REACCION):

```javascript
export function logMessage(m) {
  const msgType = getMessageType(m)
  const ignoreTypes = ['STICKER', 'REACCION', 'PROTOCOLO_SISTEMA']
  if (ignoreTypes.includes(msgType)) return  // no loguear

  // ... resto del código
}
```

### Logging a archivo + consola

```javascript
import fs from 'fs'
import { createWriteStream } from 'fs'

const logStream = createWriteStream('logs/bot.log', { flags: 'a' })

export function logMessage(m) {
  // ... construir líneas como antes

  // Imprimir en consola (con colores)
  console.log(lines.join('\n'))

  // Guardar en archivo (sin colores)
  logStream.write(lines.join('\n') + '\n')
}
```

---

## Depuración avanzada

### Ver solo mensajes de un usuario específico

Modifica `logger.js` temporalmente:

```javascript
const FILTER_JID = '51944784488@s.whatsapp.net'  // tu número

export function logMessage(m) {
  const senderJid = isGroup ? m.key?.participant : m.key?.remoteJid
  if (!senderJid.includes(FILTER_JID.split('@')[0])) return
  // ... resto
}
```

### Ver solo comandos (que empiezan con prefijo)

```javascript
const text = extractTextForLog(m)
if (!text?.startsWith('.')) return  // solo comandos
```

---

**El logger está activo por defecto.** Para desactivar completamente, comenta la línea `logMessage(m)` en `messageHandler.js`.
