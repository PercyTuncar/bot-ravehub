# Cómo agregar un nuevo comando

## Estructura de un comando

Todo comando es un archivo `.js` en `src/commands/` que exporta un objeto con esta estructura:

```javascript
export default {
  name: 'nombre',           // Obligatorio: nombre principal (sin prefijo)
  category: 'admin',        // 'admin' | 'general' | 'rpg'
  description: 'Descripción', // Obligatorio: texto para ayuda
  execute: async (sock, m, args, context) => { ... }, // Obligatorio

  // Opcionales:
  aliases: ['alias1', 'a'],   // Array de palabras alternativas
  adminOnly: false,           // true = solo admins del grupo
  groupOnly: false,           // true = solo en grupos
  isGame: false               // true = comando de juego/RPG
}
```

## Parámetros de `execute`

| Parámetro | Tipo | Descripción |
|---|---|---|
| `sock` | `MakeWASocket` | Instancia de Baileys para enviar mensajes y acciones |
| `m` | `WAMessage` | Mensaje completo (incluye `m.key`, `m.message`, `m.pushName`) |
| `args` | `string[]` | Array de palabras después del comando |
| `context` | `object` | Datos pre-calculados por `messageHandler` (ver abajo) |

## Campos de `context`

| Campo | Tipo | Descripción |
|---|---|---|
| `chatJid` | `string` | JID del chat (grupo o individual) |
| `senderJid` | `string` | JID/LID del remitente |
| `senderJidAlt` | `string` | JID alternativo (PN ↔ LID) |
| `isGroup` | `boolean` | `true` si es grupo |
| `fromMe` | `boolean` | `true` si el bot envió el mensaje |
| `isGroupAdmin` | `boolean` | `true` si el remitente es admin del grupo |
| `isBotAdmin` | `boolean` | `true` si el bot es admin del grupo |
| `isBotOwner` | `boolean` | `true` si el remitente es el dueño del bot (BOT_NUMBER) |
| `groupMetadata` | `object` | Metadata del grupo (si `isGroup`) |
| `dbUser` | `User` | Documento Mongoose del usuario (ya cargado) |
| `textBody` | `string` | Texto completo del mensaje |
| `args` | `string[]` | Mismos args que el segundo parámetro |

## Ejemplo mínimo

`src/commands/general/hola.js`:

```javascript
export default {
  name: 'hola',
  category: 'general',
  description: 'Saluda al usuario.',
  execute: async (sock, m, args, context) => {
    const { chatJid } = context
    await sock.sendMessage(chatJid, { text: '¡Hola! 👋' })
  }
}
```

## Comandos de administración del bot (dueño)

Algunos comandos están diseñados para ser ejecutados únicamente por el dueño del bot, generalmente desde su chat privado (DM). Estos comandos **no** deben usar `adminOnly: true` (que verifica `isGroupAdmin`), sino que deben validar `context.isBotOwner` dentro de `execute`.

Ejemplo:

```javascript
export default {
  name: 'boton',
  category: 'admin',
  adminOnly: false,  // No usar adminOnly para comandos de dueño en DM
  groupOnly: false,
  execute: async (sock, m, args, context) => {
    const { isGroup, senderJid } = context

    // Validar que sea DM del bot
    if (isGroup) {
      return sock.sendMessage(chatJid, { text: '⛔ Solo en DM.' })
    }

    // Validar que quien ejecuta es el dueño
    if (!context.isBotOwner) {
      return sock.sendMessage(chatJid, { text: '⛔ Solo el dueño puede usar esto.' })
    }

    // Lógica del comando...
  }
}
```

## Activación/desactivación por grupo

El bot puede encenderse o apagarse en grupos individuales usando los comandos `.boton` y `.botoff`. Esto se guarda en el modelo `Group` (campo `active`, boolean, default `true`).

- **`messageHandler`** consulta el campo `active` de `Group` al recibir mensaje de un grupo.
- Si `active === false`, el bot **no procesa comandos** (aún así loguea el mensaje).
- El campo `active` se crea en `true` la primera vez que el bot recibe un mensaje de un grupo nuevo.
- Los comandos `.boton` y `.botoff` modifican este campo.

## Buenas prácticas
[ ... resto del contenido original ... ]

1. **Self-execution**: Si el comando debe permitir que el bot se ejecute a sí mismo, verificar `context.fromMe` y `context.senderJid.includes(BOT_NUMBER)`.
2. **DB updates**: Usar `User.findOneAndUpdate` para ajustes sin overwrite total; el `dbUser` en `context` ya está disponible.
3. **Menciones**: Usar `mentions: [jid]` en `sendMessage` para notificar sin mostrar el número en texto.
4. **Errores**: Manejar con `try/catch` dentro del comando; `messageHandler` ya tiene un catch genérico.
5. **Group-only**: Si el comando requiere `groupMetadata`, verificarlo antes de usarlo (aunque `messageHandler` ya lo provee en `context`).
6. **Warns y bans**: Revisar `dbUser.warns` y `dbUser.isBanned` directamente; el `messageHandler` ya rechaza usuarios baneados.