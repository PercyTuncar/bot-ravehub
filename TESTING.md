# Guía de Testing — Verificar Funcionalidades

Sigue estos pasos **después** de que el bot se conecte exitosamente a MongoDB y escanees el QR.

---

## Prerrequisitos

- Bot conectado a WhatsApp (`✅ Bot conectado a WhatsApp exitosamente.`)
- Bot añadido a al menos **un grupo** donde seas administrador (para probar comandos admin)
- Tú también estés en ese grupo (para probar comandos generales)

---

## 1. Verificar Logger en Consola

### Qué hacer:
Envía **cualquier mensaje** en un grupo donde esté el bot (ej: `hola`).

### Qué ver en consola:

Inmediatamente deberías ver un bloque como este:

```
────────────────────────────────────────────────────────────
  ✉  NUEVO MENSAJE — 👥 GRUPO
  🕐 27/04/2026, 17:45:12   📦 Tipo: TEXTO
  👤 Remitente : Tu Nombre (51944784488)
  💬 Grupo     : 120363012345678901 [GRUPO]
  📝 Contenido : "hola"
  🔑 ID msg    : 3EB0ABC123DEF456
────────────────────────────────────────────────────────────
```

**Validaciones:**
- ✅ Aparece bloque con línea separadora (`─` x 60)
- ✅ Emoji correcto según origen: 👥 GRUPO, 💬 DM, o 🤖 BOT
- ✅ Timestamp con fecha y hora exacta
- ✅ Tipo detectado: `TEXTO` (si es texto simple)
- ✅ Remitente muestra tu nombre de WhatsApp y número缩写
- ✅ Contenido aparece entre comillas
- ✅ ID del mensaje al final (cadena hexadecimal)

### Probar otros tipos de mensaje:

| Prueba | Qué enviar | Tipo esperado |
|---|---|---|
| Texto con reply | Responde a un mensaje con cualquier texto | `TEXTO_EXTENDIDO` + línea `↩️  Es respuesta a otro mensaje` |
| Imagen | Envía una foto (puede ser sin caption) | `IMAGEN` y Contenido: `(sin texto — es IMAGEN)` |
| Sticker | Envía un sticker | `STICKER` |
| Video | Envía un video | `VIDEO` |

---

## 2. Verificar Notificación de Conexión al DM

### Qué hacer:

1. Si el bot ya estaba conectado, **reinícialo**:
   ```bash
   # En la terminal, Ctrl+C para detener
   npm start
   ```

2. Escanea el QR nuevamente (si lo pide).

3. Espera ~2 segundos после `✅ Bot conectado a WhatsApp exitosamente.`

### Qué ver:

**En consola:**
```
📨 Notificación de conexión enviada al DM del bot.
```

**En WhatsApp:**
Abre el chat contigo mismo (el número del bot). Debería haber recibido este mensaje:

```
╔═══════════════════════════╗
║   🟢  BOT CONECTADO       ║
╚═══════════════════════════╝

✅ Conexión establecida correctamente.

📋 Detalles de la sesión:
• 🕐 Hora de conexión : 27/04/2026, 17:50:05
• 📱 Número del bot   : +51944784488
• ⚙️  Prefijo activo   : .
• ⏱️  Tiempo arranque   : 0m 5s
• 🌐 Entorno          : development

El bot está listo para recibir comandos.
```

**Validaciones:**
- ✅ Mensaje llega al chat del propio bot (tu número)
- ✅ Hora es reciente (coincide con la conexión)
- ✅ Número del bot mostrado correctamente (con `+` y código de país)
- ✅ Prefijo mostrado (`. ` por defecto)
- ✅ Tiempo de arranque en minutos y segundos
- ✅ Entorno: `development` (porque `NODE_ENV=development` en tu `.env`)

---

## 3. Probar Comando `.ping`

### Qué hacer:

En cualquier chat (grupo o DM), envía:

```
.ping
```

### Qué ver en WhatsApp:

Deberías recibir algo como:

```
🏓 Pong!

📊 Estado del bot:
• ⚡ Latencia    : 245ms — 🟢 Excelente
• ⏱️  Uptime      : 0h 1m 12s
• 💾 Memoria     : 89.3 MB
• 🕐 Hora actual : 17:52:15
• ⚙️  Prefijo     : .
• 🌐 Entorno     : development
```

**Validaciones:**
- ✅ Responde con `🏓 Pong!`
- ✅ Muestra latencia en ms con emoji de color (🟢 <500ms, 🟡 500-1500ms, 🟠 1500-4000ms, 🔴 >4000ms)
- ✅ Uptime muestra horas, minutos, segundos
- ✅ Memoria en MB (normalmente 80-120 MB)
- ✅ Hora actual formateada
- ✅ Prefijo y entorno correctos

### Probar latencia alta:

Para ver el cambio de color, puedes hacer que el bot "tarde" agregando un `setTimeout` en el código de `ping.js` (solo para test):

```javascript
// En src/commands/general/ping.js, dentro de execute:
await new Promise(r => setTimeout(r, 3000))  // 3 segundos de delay
```

Luego `.ping` debería mostrar `🔴 Muy lenta` y latencia ~3000ms.

**Recuerda eliminar ese delay después de probar.**

---

## 4. Verificar que el Logger captura el `.ping`

Después de enviar `.ping`, en consola deberías ver **dos bloques**:

1. **Tu mensaje** (`.ping`) — origen 👥 GRUPO o 💬 DM
2. **La respuesta del bot** — origen 🤖 BOT (self)

Ejemplo:

```
────────────────────────────────────────────────────────────
  ✉  NUEVO MENSAJE — 👥 GRUPO
  🕐 27/04/2026, 17:45:12   📦 Tipo: TEXTO
  📌 Es comando  : true
  👤 Remitente : Tu Nombre (51944784488)
  💬 Grupo     : 120363012345678901 [GRUPO]
  📝 Contenido : ".ping"
  🔑 ID msg    : 3EB0ABC123DEF456
────────────────────────────────────────────────────────────
```

**Nota:** Ambos mensajes tienen timestamp similar (diferencia de ms). El segundo es la respuesta del bot.

---

## 5. Comandos que NO generan respuesta visible

Algunos comandos como `.tag` o `.tagnoadmin` **solo reenvían contenido** (menciones). El mensaje del bot no tiene "contenido" textual (solo menciones), por lo que el logger mostrará:

```
📝 Contenido : "(sin texto — es OTRO)"  // o "OTRO" si no es texto visible
```

Eso es normal — el texto de la mención está en el campo `mentions` del mensaje, no en `text`.

---

## 6. Probar mensajes sin texto (imágenes, videos)

Envía una imagen sin caption:

**En consola:**
```
📝 Contenido : (sin texto — es IMAGEN)
📦 Tipo: IMAGEN
```

Si tiene caption:
```
📝 Contenido : "Mira esta foto"
📦 Tipo: IMAGEN
```

---

## 7. Verificar que el logger NO interfiere con comandos

Los comandos deben funcionar exactamente igual que antes. Prueba:

```
.ranking
.perfil
.warn @usuario spam  (si eres admin)
```

Todos deben responder correctamente **y** aparecer en el logger.

---

## 8. Desactivar logger (opcional)

Si los colores o el volumen de logs te molestan:

**Opción A — Variable de entorno (recomendado):**

Añade a `.env`:
```env
LOG_MESSAGES=false
```

Modifica `messageHandler.js` (línea 23):

```javascript
if (process.env.LOG_MESSAGES !== 'false') {
  logMessage(m)
}
```

**Opción B — Comentar línea:**

En `messageHandler.js`, cambia:
```javascript
logMessage(m)
```
a:
```javascript
// logMessage(m)  // desactivado temporalmente
```

Reinicia el bot.

---

## 9. Logs en archivo (opcional)

Para guardar historial:

```bash
# Carpeta logs
mkdir logs

# Ejecutar con redirección (PowerShell)
npm start > logs/bot-$(Get-Date -Format "yyyyMMdd").log 2>&1

# O en CMD
npm start >> logs/bot.log 2>&1
```

Luego puedes abrir el `.log` para revisar mensajes pasados.

---

## 10. Resumen de verificación

| ✅ | Prueba | Cómo verificar |
|---|---|---|
| 1 | Logger muestra mensajes | Consola muestra bloques con colores |
| 2 | Notificación de conexión llega al DM del bot | Chat contigo mismo tiene mensaje de "BOT CONECTADO" |
| 3 | `.ping` responde con latencia y uptime | Mensaje de respuesta con datos numéricos |
| 4 | Mensajes del bot también se loguean | Bloque con emoji 🤖 BOT (self) |
| 5 | Tipos correctos (TEXTO, IMAGEN, etc.) | Depende del contenido enviado |
| 6 | Reply muestra ↩️ | Enviar reply a un mensaje y ver línea azul |
| 7 | Funcionamiento normal de comandos | `.ranking`, `.perfil` responden igual que antes |
| 8 | Desactivar logger funciona | Añadir `LOG_MESSAGES=false` y no ver bloques |
| 9 | `.grouplist` muestra grupos | En DM del bot, enviar `.grouplist` y ver lista |
| 10 | `.boton` activa bot en grupo | Usar `.boton <id>` y luego enviar comando en ese grupo |
| 11 | `.botoff` desactiva bot en grupo | Usar `.botoff <id>` y verificar que el bot no responde |

---

## 11. Pruebas de activación/desactivación de grupos

Estos comandos solo funcionan en el **DM del bot** (chat privado). Necesitas haber escaneado el QR y tener acceso al chat contigo mismo (el número del bot).

### 11.1 Probar `.grouplist`

1. Asegúrate de que el bot esté en al menos 1 grupo.
2. Abre el chat del bot (tu propio número) y envía:
   ```
   .grouplist
   ```
3. Deberías recibir un mensaje con la lista de grupos:

   ```
   📊 GRUPOS DONDE EL BOT ESTÁ AGREGADO
   Total: 2 grupo(s)

   1. *Mi Comunidad*
      🔑 ID: 120363012345678901@g.us
      👥 Miembros: 47
      🤖 Bot admin: ✅ Sí
      📝 Descripción: Charlas técnicas
      📅 Creado: 15/03/2026

   2. *Amigos*
      🔑 ID: 120363098765432109@g.us
      👥 Miembros: 12
      🤖 Bot admin: ❌ No
   ```

4. Copia el JID de uno de los grupos (ej: `120363012345678901@g.us`).

### 11.2 Probar `.boton` (activar)

1. En el DM del bot, envía:
   ```
   .boton 120363012345678901@g.us
   ```
   (reemplaza con el ID real de un grupo)

2. Respuesta esperada:
   ```
   ✅ Bot ACTIVADO en el grupo:
   📌 Nombre: Mi Comunidad
   🔑 ID: 120363012345678901@g.us
   📊 Estado: Encendido
   ```

3. Ve al grupo y prueba un comando que requiera que el bot sea admin (ej: `.tag` si eres admin, o `.ping` que no requiere admin). Debería responder.

4. En consola, verás el log del mensaje y la respuesta.

### 11.3 Probar `.botoff` (desactivar)

1. En DM del bot:
   ```
   .botoff 120363012345678901@g.us
   ```

2. Respuesta:
   ```
   ✅ Bot DESACTIVADO en el grupo:
   📌 Nombre: Mi Comunidad
   🔑 ID: 120363012345678901@g.us
   📊 Estado: Apagado

   ❌ El bot ya no responderá a comandos en este grupo.
   ```

3. Vuelve al grupo y envía `.ping`.

4. **Resultado esperado:** El bot NO responde (pero el mensaje SÍ se loguea en consola). Eso confirma que el bot está silenciado en ese grupo.

5. En consola, solo verás el log de tu mensaje (el bot no ejecutó el comando, por lo que no hay log de respuesta).

### 11.4 Probar reactivación

1. En DM: `.boton <id>` de nuevo.
2. En grupo: `.ping` → ahora debería responder.

### 11.5 Probar con ID por reply

En DM del bot, puedes responder a un mensaje del grupo con `.boton`:

1. En el grupo, el bot habrá enviado algún mensaje (ej: `.ping`). Mantén presionado ese mensaje → **Reply** (citar).
2. Ve al DM del bot y envía `.boton` (sin args).
3. El bot extraerá automáticamente el `chatJid` del mensaje citado y activará ese grupo.

Lo mismo para `.botoff`.

### 11.6 Verificar estado en base de datos

Conéctate a MongoDB Atlas y revisa la colección `groups`:

```javascript
db.groups.find({ jid: "120363012345678901@g.us" })
```

Deberías ver:
```json
{
  "_id": "...",
  "jid": "120363012345678901@g.us",
  "name": "Mi Comunidad",
  "active": true,   // o false si desactivado
  "createdAt": "2026-04-27T..."
}
```

Cambiar `active` manualmente en DB also afecta el comportamiento del bot (lee el campo cada mensaje).

---

## Preguntas frecuentes

**¿Los colores no se ven en mi terminal?**
- Usa **Windows Terminal** (moderno) o **VS Code terminal integrado**.
- `cmd.exe` clásico no soporta ANSI colors.
- PowerShell 5+ sí soporta, pero depende de la configuración.

**¿Por qué no veo el mensaje de notificación en mi DM?**
- Verifica que `BOT_NUMBER` en `.env` sea tu número real (sin `+`, con código de país)
- El bot se envía el mensaje a `BOT_NUMBER@s.whatsapp.net`. Si ese número no coincide con el autenticado, falla.
- Revisa la consola: debe decir `📨 Notificación de conexión enviada al DM del bot.` Si dice error, copia y pega el mensaje.

**¿El logger ralentiza el bot?**
No. `logMessage()` se ejecuta sincrónicamente pero es rápido (solo `console.log`). El impacto es mínimo.

**¿Puedo cambiar los emojis?**
Sí, edita `logger.js` — busca los strings como `'✉  NUEVO MENSAJE — '` y cambia los emojis.

---

**Listo.** Ejecuta las pruebas en orden y verifica cada ítem. Si algo falla, comparte el output de consola y el mensaje de error (si hay).
