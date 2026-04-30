# Documento de Requisitos del Producto (PRD)

**Nombre del Proyecto:** WhatsApp Modular Bot — Motor Baileys
**Versión:** 3.0.0
**Fecha:** Abril 2026
**Estado:** Listo para entrega al programador

---

## ÍNDICE

1. [Visión y Objetivos](#1-visión-y-objetivos)
2. [Stack Tecnológico](#2-stack-tecnológico)
3. [Advertencias Críticas de Baileys v7.x](#3-advertencias-críticas-de-baileys-v7x)
4. [Sistema LID — Identificación de Usuarios en v7](#4-sistema-lid--identificación-de-usuarios-en-v7)
5. [Estructura Completa del Proyecto](#5-estructura-completa-del-proyecto)
6. [Variables de Entorno (.env)](#6-variables-de-entorno-env)
7. [Flujo General del Sistema](#7-flujo-general-del-sistema)
8. [Autenticación y Conexión (src/index.js)](#8-autenticación-y-conexión-srcindexjs)
9. [Módulo de Configuración (src/config/env.js)](#9-módulo-de-configuración-srcconfigenvjs)
10. [Base de Datos — Modelos MongoDB](#10-base-de-datos--modelos-mongodb)
11. [Handlers — Núcleo del Bot](#11-handlers--núcleo-del-bot)
12. [Utilidades (src/utils/)](#12-utilidades-srcutils)
13. [Estándar de Comandos](#13-estándar-de-comandos)
14. [Comandos Implementados al 100%](#14-comandos-implementados-al-100)
15. [Buenas Prácticas Obligatorias](#15-buenas-prácticas-obligatorias)
16. [package.json y dependencias](#16-packagejson-y-dependencias)
17. [README.md del Proyecto](#17-readmemd-del-proyecto)

---

## 1. Visión y Objetivos

Crear un bot de WhatsApp de alto rendimiento y arquitectura modular que sirva como base sólida para comunidades, sistemas de gestión y juegos de rol (RPG). El sistema debe:

- Conectarse a WhatsApp mediante WebSocket usando Baileys v7.x (sin navegador, sin Selenium).
- Almacenar estados de usuarios de forma persistente y rápida en MongoDB Atlas (tier gratuito M0).
- Permitir añadir nuevos comandos sin modificar el núcleo del bot.
- Identificar a cada usuario de forma única y permanente mediante su JID/LID de WhatsApp.
- Registrar cada mensaje enviado por los usuarios en la base de datos para un sistema de ranking.
- Soportar un sistema de warns completo con motivo, fecha, admin responsable, y expulsión automática al alcanzar el límite.
- Permitir que el propio número del bot ejecute comandos (self-execution).
- Usar un prefijo configurable desde `.env` (`.` por defecto).

---

## 2. Stack Tecnológico

| Componente | Tecnología | Versión | Notas |
|---|---|---|---|
| Runtime | Node.js | **≥ 17.0.0** (recomendado ≥ 20 LTS) | Baileys wiki oficial: Node 17+ requerido |
| Módulo WhatsApp | `@whiskeysockets/baileys` | `7.0.0-rc.9` (última en npm) | Paquete npm: `baileys` o `@whiskeysockets/baileys` |
| Base de datos | MongoDB Atlas + Mongoose | mongoose `^8.x` | Tier M0 gratuito |
| Módulo sistema | ESM (`import`/`export`) | — | Baileys 7.x exporta solo ESM. `"type": "module"` en package.json es OBLIGATORIO |
| Logger | `pino` | `^8.x` | Baileys usa pino internamente |
| Error handling | `@hapi/boom` | `^10.x` | Para interpretar `DisconnectReason` |
| Variables de entorno | `dotenv` | `^16.x` | Cargar `.env` al inicio |
| QR en terminal | `qrcode` | `^1.5.x` | Para renderizar el QR en consola. **NO usar `printQRInTerminal: true`** (ver sección 3) |

> **IMPORTANTE:** Baileys 7.x abandonó CommonJS completamente a partir de 6.8.0. Si se intenta usar `require()`, el bot fallará. Todo el proyecto debe ser ESM puro.

---

## 3. Advertencias Críticas de Baileys v7.x

Estas son diferencias fundamentales respecto a versiones anteriores que el programador **no debe asumir** basándose en guías de versiones antiguas.

### 3.1 `useMultiFileAuthState` NO debe usarse en producción

La documentación oficial de Baileys wiki (2026) advierte explícitamente:

> "The auth state should be implemented from scratch, taking the built-in `useMultiFileAuthState` function as an inspiration. DO NOT rely on it in prod! It is very inefficient and is purely for demo purposes."

**Para este proyecto**, se usará `useMultiFileAuthState` dado que es una base inicial en desarrollo. El programador debe tener esto en cuenta y podrá refactorizarlo a un auth state propio con MongoDB cuando el proyecto escale.

### 3.2 Sistema LID en v7.x — Cambio de identificación de usuarios

Baileys 7.x implementó el sistema LID (Local Identifier) de WhatsApp. Esto cambia cómo se identifica a los usuarios. Ver sección completa en [Sección 4](#4-sistema-lid--identificación-de-usuarios-en-v7).

### 3.3 `printQRInTerminal` y la generación del QR

La opción `printQRInTerminal: true` en `makeWASocket` era de versiones anteriores. En Baileys v7.x, la forma correcta según la documentación oficial es:

1. **Escuchar el evento `connection.update`** y extraer el campo `qr` del update.
2. **Usar el paquete `qrcode`** para renderizarlo en la terminal.

Esto es así porque en producción se podría querer enviar el QR a un frontend en lugar de la terminal.

### 3.4 ESM puro — Cambio de importación

En versiones previas existía el quirk `makeWASocket.default`. En v7.x Baileys exporta directamente como ESM. La importación correcta es:

```javascript
import makeWASocket, { DisconnectReason, useMultiFileAuthState } from '@whiskeysockets/baileys'
// NO: const makeWASocket = require('baileys').default  ← INCORRECTO
```

### 3.5 Números de ACK eliminados

Baileys v7.x ya no envía ACKs en entrega exitosa de mensajes. WhatsApp baneaba números por ese comportamiento.

### 3.6 `fetchLatestBaileysVersion` — sigue siendo recomendado

Aunque no es estrictamente obligatorio en todos los escenarios, seguir usando `fetchLatestBaileysVersion()` garantiza que el bot negocie el protocolo con la versión más reciente de WhatsApp Web.

---

## 4. Sistema LID — Identificación de Usuarios en v7

Este es el cambio más importante de Baileys v7.x y afecta directamente cómo identificamos a los usuarios.

### ¿Qué es el LID?

WhatsApp introdujo el sistema **LID (Local Identifier)** para anonimizar usuarios en grupos grandes. Ahora cada usuario tiene dos identificadores:

- **PN (Phone Number JID):** Formato antiguo `51999999999@s.whatsapp.net`. Sigue existiendo.
- **LID:** Nuevo identificador único por usuario (no por grupo). Formato diferente al PN.

En v7.x, **las nuevas sesiones Signal usan LID por defecto**. Las sesiones viejas se migran gradualmente.

### Impacto en `m.key`

En Baileys 6.8+ (y por tanto en 7.x), `m.key` tiene campos adicionales:

```javascript
{
  key: {
    remoteJid: string,        // JID del CHAT (grupo o individual)
    fromMe: boolean,          // true si el bot envió el mensaje
    id: string,               // ID único del mensaje
    participant?: string,     // JID/LID del AUTOR en un grupo
    remoteJidAlt?: string,    // JID alternativo para DMs (LID <-> PN)
    participantAlt?: string   // JID alternativo del participante en grupos
  }
}
```

### Impacto en `GroupMetadata.participants`

En v7.x, cada participante del grupo ya no tiene campo `jid` / `lid` separados. Ahora tiene:

```javascript
{
  id: string,          // ID preferido por WhatsApp (puede ser LID o PN)
  phoneNumber?: string, // Presente si id es un LID
  lid?: string,         // Presente si id es un PN
  admin: 'admin' | 'superadmin' | null
}
```

### Estrategia de identificación para la base de datos

Para guardar al usuario de forma persistente y que **nunca cambie su identidad**, se debe:

1. Usar el campo `id` del participante/sender como identificador primario en MongoDB (campo `jid` del modelo).
2. Guardar también `participantAlt` cuando esté disponible como campo `jidAlt` en el modelo.
3. **No depender del número de teléfono** para identificar al usuario. El `id` de WhatsApp es el identificador confiable.

### Función de extracción del sender (correcta para v7.x)

```javascript
// src/utils/messageUtils.js

/**
 * Extrae el JID/LID del remitente de forma correcta para Baileys v7.x
 * En grupos: usa m.key.participant (puede ser LID)
 * En chats 1:1: usa m.key.remoteJid
 * Siempre prioriza el campo `id` canónico de WhatsApp
 */
export function getSenderJid(m) {
  const chatJid = m.key.remoteJid
  const isGroup = chatJid?.endsWith('@g.us')
  return isGroup ? m.key.participant : chatJid
}

/**
 * Extrae el JID alternativo (PN si el principal es LID, o viceversa)
 * Útil para mantener mapeo LID <-> PN en la base de datos
 */
export function getSenderJidAlt(m) {
  const isGroup = m.key.remoteJid?.endsWith('@g.us')
  return isGroup ? m.key.participantAlt : m.key.remoteJidAlt
}
```

---

## 5. Estructura Completa del Proyecto

```
📦 whatsapp-bot-core/
 ├── 📂 src/
 │   ├── 📂 commands/                ← Todos los comandos del bot
 │   │   ├── 📂 admin/               ← Comandos exclusivos de admins de grupo
 │   │   │   ├── 📜 warn.js
 │   │   │   ├── 📜 unwarn.js
 │   │   │   ├── 📜 kick.js
 │   │   │   └── 📜 tagnoadmin.js
 │   │   ├── 📂 general/             ← Comandos disponibles para todos los usuarios
 │   │   │   ├── 📜 tag.js
 │   │   │   ├── 📜 ranking.js
 │   │   │   └── 📜 perfil.js
 │   │   └── 📂 rpg/                 ← Comandos de juego/rol (preparados para expansión)
 │   │       └── 📜 stats.js
 │   ├── 📂 config/
 │   │   └── 📜 env.js               ← Validación y exportación de variables de entorno
 │   ├── 📂 database/
 │   │   ├── 📜 connection.js        ← Función de conexión a MongoDB
 │   │   ├── 📜 User.js              ← Modelo Mongoose del usuario
 │   │   └── 📜 Group.js             ← Modelo Mongoose del grupo
 │   ├── 📂 handlers/
 │   │   ├── 📜 messageHandler.js    ← Procesamiento de cada mensaje entrante
 │   │   └── 📜 commandLoader.js     ← Carga dinámica de todos los comandos
 │   ├── 📂 utils/
 │   │   ├── 📜 messageUtils.js      ← Helpers: extractText, getSenderJid, etc.
 │   │   └── 📜 groupUtils.js        ← Helpers para operaciones de grupo
 │   └── 📜 index.js                 ← Punto de entrada, inicializa socket y DB
 ├── 📂 auth_info_baileys/           ← GENERADA AUTOMÁTICAMENTE por Baileys (no editar)
 ├── 📜 .env                         ← Variables de entorno (nunca subir a git)
 ├── 📜 .env.example                 ← Plantilla de variables de entorno (sí subir a git)
 ├── 📜 .gitignore
 ├── 📜 package.json
 └── 📜 README.md
```

### Descripción de cada carpeta y archivo

#### `src/index.js`
Punto de entrada del bot. Es el único archivo que se ejecuta directamente (`node src/index.js`). Responsabilidades:
- Cargar variables de entorno desde `.env`.
- Iniciar la conexión a MongoDB llamando a `connectDB()`.
- Cargar todos los comandos llamando a `loadCommands()`.
- Crear el socket de Baileys con `makeWASocket`.
- Gestionar el ciclo de vida de la conexión: QR, reconexión, desconexión permanente.
- Escuchar el evento `messages.upsert` y delegar cada mensaje a `messageHandler`.

#### `src/config/env.js`
Módulo que importa y valida todas las variables de entorno. Exporta constantes con nombre. Así el resto del código nunca usa `process.env.XXX` directamente — todo pasa por este módulo, lo que facilita el mantenimiento y previene errores por variables no definidas.

#### `src/database/connection.js`
Función `connectDB()` que establece la conexión a MongoDB Atlas usando Mongoose. Si falla, detiene el proceso con `process.exit(1)`. Se llama una sola vez al inicio.

#### `src/database/User.js`
Modelo Mongoose del usuario. Define todos los campos del perfil de usuario: identificadores, contador de mensajes, wallet, vida, warns, etc. Es el modelo central del bot.

#### `src/database/Group.js`
Modelo Mongoose del grupo. Permite guardar configuraciones por grupo: prefijo personalizado (futuro), idioma, módulos activos, etc.

#### `src/handlers/commandLoader.js`
Lee dinámicamente todas las subcarpetas de `src/commands/` y carga cada archivo `.js` como un módulo. Registra el comando por su `name` y también crea entradas para cada alias. Retorna un `Map` de `string → CommandObject`. Esta carga se hace **una sola vez al inicio**.

#### `src/handlers/messageHandler.js`
Función central que procesa cada mensaje entrante. Recibe `(sock, m, commands)`. Sus responsabilidades en orden:
1. Ignorar mensajes sin contenido.
2. Extraer `chatJid`, `senderJid`, `isGroup`, `fromMe`.
3. Permitir self-execution si `fromMe` y el número es el bot.
4. Actualizar conteo de mensajes en DB (no bloqueante).
5. Verificar prefijo de comando.
6. Buscar el comando en el Map (por nombre o alias).
7. Pre-calcular contexto de grupo si aplica.
8. Verificar permisos (groupOnly, adminOnly).
9. Verificar si el usuario está baneado.
10. Ejecutar el comando con manejo de errores.

#### `src/utils/messageUtils.js`
Funciones helper reutilizables para extraer texto de mensajes (que en Baileys puede estar en múltiples propiedades según el tipo), obtener el JID del sender, y otras operaciones comunes sobre `WAMessage`.

#### `src/utils/groupUtils.js`
Funciones helper para operaciones de grupo: obtener lista de admins de un grupo, verificar si un JID es admin, filtrar participantes.

#### `src/commands/admin/`
Contiene comandos que solo pueden ejecutar los **administradores del grupo de WhatsApp**. Cada archivo exporta un objeto con `adminOnly: true`. Archivos: `warn.js`, `unwarn.js`, `kick.js`, `tagnoadmin.js`.

#### `src/commands/general/`
Contiene comandos disponibles para **todos los usuarios** del grupo o chat. Archivos: `tag.js` (admin only por política), `ranking.js`, `perfil.js`.

#### `src/commands/rpg/`
Carpeta reservada para **comandos de juego de rol** (economía, combate, inventario, etc.). `stats.js` es el comando base que muestra el perfil RPG del usuario.

#### `auth_info_baileys/`
Carpeta generada automáticamente por Baileys al escanear el QR. Contiene las credenciales cifradas de la sesión de WhatsApp Web. **No debe editarse, no debe subirse a Git.** Si se elimina, el bot pedirá escanear el QR nuevamente.

---

## 6. Variables de Entorno (.env)

```env
# ─── PREFIJO DE COMANDOS ─────────────────────────────────────────────────────
# Carácter que debe preceder a cada comando. Por defecto: punto (.)
# Ejemplos válidos: . / ! / # / $
PREFIX=.

# ─── NÚMERO DEL BOT ──────────────────────────────────────────────────────────
# Número de teléfono del bot en formato E.164 SIN el signo +
# Solo dígitos: código de país + número completo, sin espacios ni guiones
# Ejemplo Colombia: 573001234567
# Ejemplo Perú:     51999999999
BOT_NUMBER=51999999999

# ─── BASE DE DATOS ────────────────────────────────────────────────────────────
# URI de conexión de MongoDB Atlas (tier M0 gratuito)
# Formato: mongodb+srv://USUARIO:CONTRASEÑA@CLUSTER.mongodb.net/NOMBRE_DB
MONGO_URI=mongodb+srv://usuario:contraseña@cluster.mongodb.net/botdb

# ─── ENTORNO ──────────────────────────────────────────────────────────────────
NODE_ENV=production

# ─── SISTEMA DE WARNS ────────────────────────────────────────────────────────
# Número de warns antes del kick automático. Por defecto: 3
WARN_LIMIT=3
```

### `.env.example` (subir a Git, sin valores reales)

```env
PREFIX=.
BOT_NUMBER=CODIGO_PAIS_SIN_MAS_NUMERO_COMPLETO
MONGO_URI=mongodb+srv://USUARIO:CONTRASEÑA@CLUSTER.mongodb.net/NOMBRE_DB
NODE_ENV=production
WARN_LIMIT=3
```

### `.gitignore`

```
node_modules/
auth_info_baileys/
.env
*.log
```

---

## 7. Flujo General del Sistema

```
[Inicio: node src/index.js]
         │
         ├─► Cargar .env (dotenv)
         ├─► Validar variables (src/config/env.js)
         ├─► Conectar MongoDB (src/database/connection.js)
         ├─► Cargar comandos (src/handlers/commandLoader.js)
         │       └─► Lee src/commands/admin/*.js
         │       └─► Lee src/commands/general/*.js
         │       └─► Lee src/commands/rpg/*.js
         │       └─► Registra en Map: nombre → comando, alias → comando
         └─► Crear socket Baileys (makeWASocket)
                  │
                  ├─► Evento: connection.update
                  │       ├─► qr disponible → renderizar QR en terminal
                  │       ├─► connection = 'open' → verificar BOT_NUMBER
                  │       └─► connection = 'close' → reconectar o salir
                  │
                  ├─► Evento: creds.update → saveCreds()
                  │
                  └─► Evento: messages.upsert (type = 'notify')
                           └─► Para cada mensaje m:
                                    └─► messageHandler(sock, m, commands)
                                             │
                                             ├─► Ignorar si !m.message
                                             ├─► Extraer chatJid, senderJid
                                             ├─► Permitir self-execution si fromMe + bot
                                             ├─► Upsert DB (msgCount++, pushName) — no bloqueante
                                             ├─► Verificar prefijo
                                             ├─► Buscar comando en Map
                                             ├─► groupMetadata (si es grupo)
                                             ├─► Verificar permisos
                                             ├─► Verificar ban
                                             └─► command.execute(sock, m, args, context)
```

---

## 8. Autenticación y Conexión (src/index.js)

```javascript
// src/index.js
import 'dotenv/config'
import makeWASocket, {
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  DisconnectReason
} from '@whiskeysockets/baileys'
import { Boom } from '@hapi/boom'
import P from 'pino'
import QRCode from 'qrcode'
import { connectDB } from './database/connection.js'
import { loadCommands } from './handlers/commandLoader.js'
import { messageHandler } from './handlers/messageHandler.js'
import { BOT_NUMBER } from './config/env.js'

// Carga inicial — ambas deben resolverse antes de conectar a WhatsApp
const commands = await loadCommands()
await connectDB()

async function connectToWhatsApp() {
  // 1. Cargar estado de autenticación desde carpeta local
  //    Si auth_info_baileys/ no existe, Baileys la crea y pedirá QR
  //    NOTA: useMultiFileAuthState es para demo/dev. Refactorizar para producción real.
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys')

  // 2. Obtener la versión más reciente del protocolo WA Web
  //    Baileys negocia esta versión con los servidores de WhatsApp
  const { version, isLatest } = await fetchLatestBaileysVersion()
  console.log(`Usando WA v${version.join('.')}, isLatest: ${isLatest}`)

  // Logger silenciado en producción para no saturar la consola
  const logger = P({ level: 'silent' })

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      // makeCacheableSignalKeyStore mejora performance de lectura/escritura de claves Signal
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    logger,
    // NO usar printQRInTerminal: true — en v7.x se maneja en el evento connection.update
    // getMessage: necesario para re-descifrado de mensajes en reconexión
    //   Baileys lo llama cuando recibe un mensaje que necesita la clave del mensaje original
    //   (ej: reenvíos recibidos durante una desconexión). Sin esto, llegan como undefined.
    getMessage: async (key) => {
      // En una implementación completa, buscar en DB por key.id
      // Para el MVP se retorna undefined (el mensaje llegará con contenido vacío)
      return undefined
    }
  })

  // 3. OBLIGATORIO: guardar credenciales en cada actualización
  //    El protocolo Signal actualiza las claves de sesión en cada mensaje.
  //    Sin este listener, la sesión se rompe al reiniciar el proceso.
  sock.ev.on('creds.update', saveCreds)

  // 4. Gestión del estado de conexión y QR
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update

    // Cuando WhatsApp provee un QR, renderizarlo en la terminal
    // Esto ocurre en la primera conexión o si la sesión fue invalidada
    if (qr) {
      console.log('\n📱 Escanea este QR con WhatsApp en tu teléfono:\n')
      console.log(await QRCode.toString(qr, { type: 'terminal', small: true }))
    }

    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error)?.output?.statusCode

      // Códigos que indican sesión terminada permanentemente — NO reconectar
      const noReconnectCodes = [
        DisconnectReason.loggedOut,          // 401 — el usuario cerró sesión
        DisconnectReason.connectionReplaced, // 440 — otra instancia tomó la sesión
        DisconnectReason.badSession          // 500 — sesión corrupta
      ]

      if (noReconnectCodes.includes(statusCode)) {
        console.error(`❌ Sesión terminada permanentemente (código ${statusCode}).`)
        console.error('Elimina la carpeta auth_info_baileys/ y reinicia el bot.')
        process.exit(1)
      } else {
        // Desconexión temporal — reconectar
        // DisconnectReason.restartRequired (515) también entra aquí: después de escanear
        //   el QR, WhatsApp desconecta al cliente para que reconecte con las credenciales.
        //   Esto es comportamiento esperado, no es un error.
        console.log(`🔄 Reconectando... (código ${statusCode})`)
        connectToWhatsApp()
      }
    } else if (connection === 'open') {
      console.log('✅ Bot conectado a WhatsApp exitosamente.')

      // Verificar que el número autenticado corresponde al definido en .env
      // sock.user.id tiene formato: "51999999999:XX@s.whatsapp.net" o LID
      if (sock.user?.id && !sock.user.id.includes(BOT_NUMBER)) {
        console.error(`❌ ATENCIÓN: El número autenticado (${sock.user.id}) no coincide con BOT_NUMBER (${BOT_NUMBER}).`)
        console.error('Si es intencional, actualiza BOT_NUMBER en .env. Si no, borra auth_info_baileys/ y reescanea.')
        // No salir — el bot puede operar, pero se advierte la inconsistencia
      }
    }
  })

  // 5. Interceptar mensajes nuevos
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    // 'notify' = mensajes nuevos en tiempo real
    // 'append' = historial al conectar / sincronización inicial — ignorar
    if (type !== 'notify') return

    // SIEMPRE iterar el array completo. Un solo evento puede contener varios mensajes.
    // Acceder solo a messages[0] causa pérdida silenciosa de mensajes.
    for (const m of messages) {
      await messageHandler(sock, m, commands)
    }
  })

  return sock
}

connectToWhatsApp()
```

### Tabla de DisconnectReason completa

| Constante | Código | Acción |
|---|---|---|
| `loggedOut` | 401 | **NO reconectar** — eliminar `auth_info_baileys/` y reescanear QR |
| `connectionClosed` | 428 | Reconectar |
| `connectionLost` | 408 | Reconectar |
| `connectionReplaced` | 440 | **NO reconectar** — otra instancia tomó la sesión |
| `timedOut` | 408 | Reconectar |
| `restartRequired` | 515 | Reconectar — comportamiento normal post-escaneo de QR |
| `badSession` | 500 | **NO reconectar** — sesión corrupta, eliminar auth y reescanear |

---

## 9. Módulo de Configuración (src/config/env.js)

```javascript
// src/config/env.js
// Centraliza todas las variables de entorno.
// El resto del código importa desde aquí — nunca usa process.env directamente.

const required = (name) => {
  const val = process.env[name]
  if (!val) {
    console.error(`❌ Variable de entorno requerida no definida: ${name}`)
    process.exit(1)
  }
  return val
}

export const BOT_NUMBER  = required('BOT_NUMBER')
export const MONGO_URI   = required('MONGO_URI')
export const PREFIX      = process.env.PREFIX || '.'
export const WARN_LIMIT  = parseInt(process.env.WARN_LIMIT) || 3
export const NODE_ENV    = process.env.NODE_ENV || 'development'
```

---

## 10. Base de Datos — Modelos MongoDB

### 10.1 Conexión (src/database/connection.js)

```javascript
// src/database/connection.js
import mongoose from 'mongoose'
import { MONGO_URI } from '../config/env.js'

export async function connectDB() {
  try {
    // mongoose.connect en v8 ya no necesita opciones de compatibilidad
    await mongoose.connect(MONGO_URI)
    console.log('✅ MongoDB conectado exitosamente.')
  } catch (error) {
    console.error('❌ Error conectando a MongoDB:', error.message)
    process.exit(1)
  }
}
```

### 10.2 Modelo User (src/database/User.js)

Este es el modelo central. Cada documento representa a un usuario único identificado por su JID/LID de WhatsApp.

```javascript
// src/database/User.js
import mongoose from 'mongoose'

// Sub-esquema para un warn individual
// Almacena toda la información del aviso: quién, cuándo, dónde y por qué
const warnSchema = new mongoose.Schema({
  reason:   { type: String, default: 'Sin motivo especificado' },
  adminJid: { type: String, required: true },   // JID del admin que aplicó el warn
  chatJid:  { type: String, required: true },   // JID del grupo donde se aplicó
  date:     { type: Date,   default: Date.now } // Timestamp exacto del warn
}, { _id: true }) // _id: true permite identificar y eliminar warns individuales

const userSchema = new mongoose.Schema({
  // ── Identificación ──────────────────────────────────────────────────────
  // jid: identificador primario del usuario en WhatsApp (puede ser LID o PN)
  // En Baileys v7.x, WhatsApp prefiere LIDs. Este campo es el id canónico.
  // NUNCA cambia para un usuario dado, a diferencia del número de teléfono.
  jid:      { type: String, required: true, unique: true, index: true },

  // jidAlt: identificador alternativo (si jid es LID, aquí va el PN, y viceversa)
  // Se extrae de m.key.participantAlt / m.key.remoteJidAlt
  // Permite hacer búsquedas cruzadas LID <-> PN
  jidAlt:   { type: String, default: null, index: true },

  // pushName: nombre de WhatsApp del usuario (el que define en su perfil)
  // Se actualiza en cada mensaje recibido — puede cambiar
  pushName: { type: String, default: '' },

  // ── Actividad y Ranking ──────────────────────────────────────────────────
  // msgCount: total de mensajes enviados en grupos donde está el bot
  // Se incrementa en cada mensaje — base del sistema de ranking
  msgCount: { type: Number, default: 0 },

  // ── Economía (RPG / Wallet) ──────────────────────────────────────────────
  // wallet: monedas del usuario (se usarán en juegos y tienda)
  wallet:   { type: Number, default: 1000 },

  // ── RPG / Estadísticas de vida ───────────────────────────────────────────
  life:     { type: Number, default: 100 },   // Puntos de vida máximos
  maxLife:  { type: Number, default: 100 },   // Vida máxima (puede subir con niveles)
  level:    { type: Number, default: 1 },     // Nivel del personaje
  xp:       { type: Number, default: 0 },     // Experiencia acumulada

  // ── Moderación ───────────────────────────────────────────────────────────
  // warns: array de advertencias. Cada elemento tiene su propio schema (ver arriba)
  warns:    { type: [warnSchema], default: [] },

  // isBanned: true si el usuario fue baneado del bot (no puede usar comandos)
  isBanned: { type: Boolean, default: false },

  // ── Meta ─────────────────────────────────────────────────────────────────
  createdAt:{ type: Date, default: Date.now },
  updatedAt:{ type: Date, default: Date.now }
})

// Índice descendente en msgCount → las consultas de ranking son O(log n)
// Sin este índice, ordenar por msgCount en colecciones grandes sería lento
userSchema.index({ msgCount: -1 })

// Pre-save: actualizar updatedAt en cada modificación
userSchema.pre('save', function (next) {
  this.updatedAt = new Date()
  next()
})

export default mongoose.model('User', userSchema)
```

### 10.3 Modelo Group (src/database/Group.js)

```javascript
// src/database/Group.js
// Almacena configuraciones por grupo. Permite personalización futura.
import mongoose from 'mongoose'

const groupSchema = new mongoose.Schema({
  // jid: JID del grupo (formato: XXXXXXXXXX-XXXXXXXXXX@g.us)
  jid:        { type: String, required: true, unique: true, index: true },

  // name: nombre del grupo (actualizable)
  name:       { type: String, default: '' },

  // prefixOverride: si está definido, sobrescribe el PREFIX global para este grupo
  // Por defecto null = usar PREFIX del .env
  prefixOverride: { type: String, default: null },

  // antiSpam, antiLink, etc. — flags para módulos futuros
  antiLink:   { type: Boolean, default: false },
  antiSpam:   { type: Boolean, default: false },

  // welcomeMsg: mensaje de bienvenida personalizado (futuro)
  welcomeMsg: { type: String, default: null },

  createdAt:  { type: Date, default: Date.now }
})

export default mongoose.model('Group', groupSchema)
```

---

## 11. Handlers — Núcleo del Bot

### 11.1 commandLoader.js

```javascript
// src/handlers/commandLoader.js
// Lee todas las subcarpetas de src/commands/ y carga cada archivo .js como un comando.
// Registra tanto el nombre principal como todos los aliases.
// Se ejecuta UNA SOLA VEZ al inicio del bot.

import { readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

// En ESM no existe __dirname — se reconstruye con fileURLToPath + dirname
const __dirname = dirname(fileURLToPath(import.meta.url))

export async function loadCommands() {
  const commands = new Map()
  const commandsPath = join(__dirname, '../commands')
  
  // Leer subcarpetas (admin, general, rpg, etc.)
  const categories = readdirSync(commandsPath, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)

  for (const category of categories) {
    const categoryPath = join(commandsPath, category)
    const files = readdirSync(categoryPath).filter(f => f.endsWith('.js'))

    for (const file of files) {
      const filePath = join(categoryPath, file)
      const mod = await import(filePath)
      const command = mod.default

      if (!command || !command.name) {
        console.warn(`⚠️ Archivo de comando sin exportación válida: ${filePath}`)
        continue
      }

      // Registrar por nombre principal
      commands.set(command.name.toLowerCase(), command)

      // Registrar por cada alias
      if (Array.isArray(command.aliases)) {
        for (const alias of command.aliases) {
          commands.set(alias.toLowerCase(), command)
        }
      }
    }
  }

  console.log(`✅ ${new Set([...commands.values()]).size} comandos cargados (${commands.size} entradas incluyendo aliases).`)
  return commands
}
```

### 11.2 messageHandler.js

```javascript
// src/handlers/messageHandler.js
// Procesamiento central de cada mensaje entrante.
// Recibe sock (socket de Baileys), m (WAMessage), commands (Map de comandos).

import User from '../database/User.js'
import { extractText, getSenderJid, getSenderJidAlt } from '../utils/messageUtils.js'
import { BOT_NUMBER, PREFIX, WARN_LIMIT } from '../config/env.js'

export async function messageHandler(sock, m, commands) {
  // ── 1. Descartar mensajes vacíos ──────────────────────────────────────────
  // m.message es null en eventos de sistema (delete, react, etc.)
  if (!m.message) return

  // ── 2. Extraer identificadores fundamentales ──────────────────────────────
  const chatJid  = m.key.remoteJid
  if (!chatJid) return

  const isGroup  = chatJid.endsWith('@g.us')
  const fromMe   = m.key.fromMe

  // En Baileys v7.x: en grupos el autor puede ser un LID o un PN
  // getSenderJid maneja correctamente ambos casos
  const senderJid = getSenderJid(m)
  if (!senderJid) return

  // JID alternativo (LID <-> PN mapping de v7.x)
  const senderJidAlt = getSenderJidAlt(m)

  // ── 3. Self-execution — el bot puede ejecutarse a sí mismo ────────────────
  // fromMe = true significa que el mensaje lo envió el propio bot (o un dispositivo
  // vinculado al mismo número). Solo procesamos si el número es el del bot.
  if (fromMe && !senderJid.includes(BOT_NUMBER)) return

  // ── 4. Actualizar DB — no bloqueante ──────────────────────────────────────
  // No usar await aquí. Bloquear el handler en operaciones de DB bajo carga alta
  // aumentaría la latencia de respuesta del bot.
  // $inc incrementa msgCount, $set actualiza pushName y jidAlt.
  // upsert: true crea el documento si no existe.
  User.findOneAndUpdate(
    { jid: senderJid },
    {
      $inc: { msgCount: 1 },
      $set: {
        pushName: m.pushName || '',
        ...(senderJidAlt ? { jidAlt: senderJidAlt } : {})
      }
    },
    { upsert: true, new: false }
  ).catch(err => console.error('DB upsert error:', err.message))

  // ── 5. Verificar prefijo ──────────────────────────────────────────────────
  const textBody = extractText(m)
  if (!textBody.startsWith(PREFIX)) return

  // Separar el comando de los argumentos
  // slice(PREFIX.length) elimina el prefijo
  // trim() elimina espacios al inicio/final
  // split(/\s+/) divide por uno o más espacios
  const [rawCmd, ...args] = textBody.slice(PREFIX.length).trim().split(/\s+/)
  if (!rawCmd) return

  const cmdName = rawCmd.toLowerCase()

  // ── 6. Buscar comando ─────────────────────────────────────────────────────
  // El Map ya tiene aliases registrados, por lo que una sola búsqueda es suficiente
  const command = commands.get(cmdName)
  if (!command) return

  // ── 7. Pre-calcular contexto de grupo ────────────────────────────────────
  // Se hace aquí una sola vez, evitando que cada comando llame groupMetadata por separado
  let groupMetadata = null
  let isGroupAdmin   = false
  let isBotAdmin     = false

  if (isGroup) {
    try {
      groupMetadata = await sock.groupMetadata(chatJid)
      
      // En GroupMetadata v7.x, participants tiene campo 'id' (puede ser LID o PN)
      // y opcionalmente 'admin' ('admin' | 'superadmin' | null)
      const adminList = groupMetadata.participants
        .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
        .map(p => p.id)

      isGroupAdmin = adminList.includes(senderJid)

      // Verificar si el propio bot es admin del grupo
      // sock.user.id puede tener formato "NUM:X@s.whatsapp.net", normalizar
      const botId = sock.user?.id?.split(':')[0] + '@s.whatsapp.net'
      isBotAdmin  = adminList.some(id => id.includes(BOT_NUMBER) || id === botId)

    } catch (e) {
      console.error(`groupMetadata error en ${chatJid}:`, e.message)
    }
  }

  // ── 8. Validaciones de permisos ───────────────────────────────────────────
  if (command.groupOnly && !isGroup) {
    return sock.sendMessage(chatJid, { text: '⛔ Este comando solo funciona en grupos.' })
  }

  if (command.adminOnly && !isGroupAdmin) {
    return sock.sendMessage(chatJid, {
      text: '⛔ Solo los administradores del grupo pueden usar este comando.',
      mentions: [senderJid]
    })
  }

  // ── 9. Obtener usuario desde DB y verificar ban ───────────────────────────
  // Este await es necesario (a diferencia del upsert) porque necesitamos saber
  // si el usuario está baneado antes de ejecutar el comando.
  const dbUser = await User.findOne({ jid: senderJid })
  if (dbUser?.isBanned) {
    return sock.sendMessage(chatJid, { text: '🚫 Estás bloqueado del bot.' })
  }

  // isBotOwner: true si el remitente es el número configurado en BOT_NUMBER
  // Permite comandos exclusivos del dueño del bot (no admins de grupo)
  const isBotOwner = senderJid.includes(BOT_NUMBER)

  // ── 10. Construir contexto ────────────────────────────────────────────────
  const context = {
    chatJid,        // JID del chat (grupo o individual)
    senderJid,      // JID/LID del remitente (identificador principal)
    senderJidAlt,   // JID/LID alternativo del remitente (PN si el principal es LID)
    isGroup,        // boolean
    fromMe,         // boolean — true si el bot envió el mensaje
    isGroupAdmin,   // boolean — true si el remitente es admin del grupo
    isBotAdmin,     // boolean — true si el bot es admin del grupo
    isBotOwner,     // boolean — true si el remitente es el dueño del bot (BOT_NUMBER)
    groupMetadata,  // objeto GroupMetadata o null
    dbUser,         // documento Mongoose del usuario o null
    textBody,       // texto completo del mensaje
    args            // Array<string> de palabras después del comando
  }

  // ── 11. Ejecutar comando ──────────────────────────────────────────────────
  try {
    await command.execute(sock, m, args, context)
  } catch (error) {
    console.error(`Error en comando "${command.name}":`, error)
    await sock.sendMessage(chatJid, {
      text: `❌ Error al ejecutar ${PREFIX}${command.name}: ${error.message}`
    })
  }
}
```

---

## 12. Utilidades (src/utils/)

### 12.1 messageUtils.js

```javascript
// src/utils/messageUtils.js
// Helpers para extraer información de mensajes WAMessage de Baileys v7.x

/**
 * Extrae el texto del mensaje independientemente de su tipo.
 * En Baileys, el texto puede estar en múltiples propiedades según el tipo de mensaje.
 * 
 * Tipos cubiertos:
 * - conversation: texto simple sin reply ni preview de link
 * - extendedTextMessage.text: texto con reply, link con preview, o estado de texto
 * - imageMessage.caption: imagen con descripción
 * - videoMessage.caption: video con descripción
 * - documentMessage.caption: archivo con título
 */
export function extractText(m) {
  return (
    m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    m.message?.imageMessage?.caption ||
    m.message?.videoMessage?.caption ||
    m.message?.documentMessage?.caption ||
    ''
  )
}

/**
 * Extrae el JID/LID del remitente.
 * En Baileys v7.x:
 * - En grupos: el autor está en m.key.participant (puede ser LID en vez de PN)
 * - En chats 1:1: el autor es m.key.remoteJid
 */
export function getSenderJid(m) {
  const chatJid = m.key?.remoteJid
  const isGroup = chatJid?.endsWith('@g.us')
  return isGroup ? m.key?.participant : chatJid
}

/**
 * Extrae el JID alternativo del remitente (campo nuevo en Baileys v7.x / 6.8+).
 * Si el principal es LID, el alternativo es el PN (número de teléfono), y viceversa.
 * Puede ser undefined si WhatsApp no lo provee.
 */
export function getSenderJidAlt(m) {
  const isGroup = m.key?.remoteJid?.endsWith('@g.us')
  return isGroup ? m.key?.participantAlt : m.key?.remoteJidAlt
}

/**
 * Extrae el JID del usuario mencionado o citado en un mensaje.
 * Utilizado en comandos como .warn, .kick, .unwarn.
 * 
 * Prioridad:
 * 1. Mensaje citado (reply) — participant del contexto
 * 2. Primera mención (@usuario) en el mensaje
 * 
 * Retorna null si no se puede determinar el objetivo.
 */
export function getTargetJid(m) {
  // Caso 1: reply a un mensaje (cita)
  const quotedParticipant = m.message?.extendedTextMessage?.contextInfo?.participant
  if (quotedParticipant) return quotedParticipant

  // Caso 2: mención directa (@número)
  const mentions = m.message?.extendedTextMessage?.contextInfo?.mentionedJid
  if (mentions?.length > 0) return mentions[0]

  return null
}

/**
 * Extrae el texto del mensaje citado (quoted message).
 * Útil en comandos .tag y .tagnoadmin para reenviar el mensaje citado.
 */
export function getQuotedText(m) {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  return (
    quoted?.conversation ||
    quoted?.extendedTextMessage?.text ||
    null
  )
}
```

### 12.2 groupUtils.js

```javascript
// src/utils/groupUtils.js
// Helpers para operaciones sobre grupos en Baileys v7.x

/**
 * Retorna la lista de JIDs/LIDs de los admins de un grupo.
 * Funciona con GroupMetadata de Baileys v7.x donde participants tiene campo 'id'.
 */
export function getAdminList(groupMetadata) {
  return groupMetadata.participants
    .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
    .map(p => p.id)
}

/**
 * Retorna la lista de JIDs/LIDs de los miembros NO admin de un grupo.
 */
export function getRegularMemberList(groupMetadata) {
  return groupMetadata.participants
    .filter(p => p.admin !== 'admin' && p.admin !== 'superadmin')
    .map(p => p.id)
}

/**
 * Retorna todos los JIDs/LIDs del grupo.
 */
export function getAllParticipants(groupMetadata) {
  return groupMetadata.participants.map(p => p.id)
}

/**
 * Verifica si un JID es admin en el grupo.
 */
export function isAdmin(jid, groupMetadata) {
  return groupMetadata.participants.some(
    p => (p.id === jid || p.phoneNumber === jid) &&
         (p.admin === 'admin' || p.admin === 'superadmin')
  )
}
```

---

## 13. Estándar de Comandos

Todo archivo en `src/commands/` debe exportar un objeto con esta estructura exacta:

```javascript
export default {
  // ── Campos obligatorios ───────────────────────────────────────────────────
  name: 'nombre',               // string — nombre principal del comando (sin prefijo)
                                // Ejemplo: 'warn' → se invoca con ".warn"

  category: 'admin',            // string — 'admin' | 'general' | 'rpg'
                                // Define en qué carpeta vive el archivo
                                // y aparece en el menú de ayuda

  description: 'Descripción.',  // string — descripción breve para el menú de ayuda

  execute: async (sock, m, args, context) => {
    // sock    — instancia makeWASocket. Usar para enviar mensajes y acciones de grupo.
    // m       — WAMessage completo. Acceso a m.key, m.message, m.pushName.
    // args    — Array<string> palabras después del comando. Ej: ['.warn', '@user', 'motivo']
    //           args sería ['@user', 'motivo'] (sin el comando).
    // context — objeto pre-calculado por messageHandler:
    //   context.chatJid        — JID del chat (grupo o individual)
    //   context.senderJid      — JID/LID del remitente
    //   context.senderJidAlt   — JID alternativo (LID <-> PN)
    //   context.isGroup        — boolean
    //   context.fromMe         — boolean
    //   context.isGroupAdmin   — boolean
    //   context.isBotAdmin     — boolean (si el bot es admin del grupo)
    //   context.isBotOwner     — boolean
    //   context.groupMetadata  — objeto GroupMetadata o null
    //   context.dbUser         — documento Mongoose del remitente o null
    //   context.textBody       — texto completo del mensaje
    //   context.args           — mismos args que el segundo parámetro
  },

  // ── Campos opcionales ─────────────────────────────────────────────────────
  aliases:   ['alias1', 'a'],   // Array<string> — palabras alternativas al nombre
                                // Ejemplo: aliases: ['w'] → ".w" ejecuta warn

  adminOnly: false,             // boolean — si true, solo admins de grupo pueden usarlo
                                // messageHandler verifica isGroupAdmin antes de execute()

  groupOnly: false,             // Si true, el comando falla en chats privados (1:1)
                                // messageHandler verifica isGroup antes de execute()

  isGame:    false,             // boolean — marcar comandos de juego/rpg (para filtros futuros)
}
```

---

## 14. Comandos Implementados al 100%

### 14.A `src/commands/admin/warn.js`

**Quién puede usarlo:** Admins del grupo únicamente (`adminOnly: true`).
**Propósito:** Aplicar una advertencia a un usuario con motivo, fecha y admin responsable. Al llegar a `WARN_LIMIT` warns, el usuario es expulsado automáticamente del grupo.
**Uso:** Responder un mensaje o mencionar al usuario + `.warn [motivo]`

```javascript
// src/commands/admin/warn.js
import User from '../../database/User.js'
import { getTargetJid } from '../../utils/messageUtils.js'
import { BOT_NUMBER, WARN_LIMIT } from '../../config/env.js'

export default {
  name: 'warn',
  aliases: ['w', 'advertir'],
  category: 'admin',
  adminOnly: true,
  groupOnly: true,
  description: 'Advierte a un usuario. Al llegar al límite de warns, lo expulsa.',

  execute: async (sock, m, args, context) => {
    const { chatJid, senderJid, isBotAdmin } = context

    // Obtener JID objetivo desde cita o mención
    const targetJid = getTargetJid(m)
    if (!targetJid) {
      return sock.sendMessage(chatJid, {
        text: `⚠️ Debes responder a un mensaje o mencionar al usuario.\nEjemplo: *${process.env.PREFIX || '.'}warn @usuario motivo*`
      })
    }

    // Proteger al bot de recibir warns
    if (targetJid.includes(BOT_NUMBER)) {
      return sock.sendMessage(chatJid, { text: '🤖 No puedo advertirme a mí mismo.' })
    }

    const reason = args.join(' ').trim() || 'Sin motivo especificado'

    // findOneAndUpdate con { new: true } devuelve el documento YA actualizado
    // Crítico: evaluar warns.length DESPUÉS del $push para saber el total real
    const updatedUser = await User.findOneAndUpdate(
      { jid: targetJid },
      {
        $push: {
          warns: {
            reason,
            adminJid: senderJid,
            chatJid
            // date se llena automáticamente por el default del schema
          }
        }
      },
      { new: true, upsert: true }
    )

    const warnCount = updatedUser.warns.length

    await sock.sendMessage(chatJid, {
      text: `⚠️ *WARN ${warnCount}/${WARN_LIMIT}*\n👤 Usuario: @${targetJid.split('@')[0]}\n📋 Motivo: ${reason}\n👮 Admin: @${senderJid.split('@')[0]}\n📅 Fecha: ${new Date().toLocaleString('es-PE')}`,
      mentions: [targetJid, senderJid]
    })

    // Expulsión automática al alcanzar el límite
    if (warnCount >= WARN_LIMIT) {
      if (!isBotAdmin) {
        return sock.sendMessage(chatJid, {
          text: `⚠️ @${targetJid.split('@')[0]} alcanzó ${WARN_LIMIT} warns pero el bot no es admin del grupo y no puede expulsarlo.`,
          mentions: [targetJid]
        })
      }

      try {
        // groupParticipantsUpdate: 'remove' expulsa al usuario del grupo
        // Puede lanzar error si el bot no tiene permisos de admin
        await sock.groupParticipantsUpdate(chatJid, [targetJid], 'remove')
        await sock.sendMessage(chatJid, {
          text: `🚫 @${targetJid.split('@')[0]} fue expulsado por acumular ${WARN_LIMIT} warns.`,
          mentions: [targetJid]
        })
      } catch (e) {
        await sock.sendMessage(chatJid, { text: `❌ No pude expulsar: ${e.message}` })
      }
    }
  }
}
```

---

### 14.B `src/commands/admin/unwarn.js`

**Quién puede usarlo:** Admins del grupo únicamente (`adminOnly: true`).
**Propósito:** Eliminar el warn más reciente de un usuario (perdonar).
**Uso:** Responder un mensaje o mencionar al usuario + `.unwarn`

```javascript
// src/commands/admin/unwarn.js
import User from '../../database/User.js'
import { getTargetJid } from '../../utils/messageUtils.js'

export default {
  name: 'unwarn',
  aliases: ['uw', 'perdonar'],
  category: 'admin',
  adminOnly: true,
  groupOnly: true,
  description: 'Elimina el warn más reciente de un usuario.',

  execute: async (sock, m, args, context) => {
    const { chatJid } = context

    const targetJid = getTargetJid(m)
    if (!targetJid) {
      return sock.sendMessage(chatJid, {
        text: '⚠️ Responde a un mensaje del usuario o menciónalo para eliminar su warn.'
      })
    }

    // $pop con valor 1 elimina el ÚLTIMO elemento del array warns
    // $pop con valor -1 eliminaría el primero
    const updatedUser = await User.findOneAndUpdate(
      { jid: targetJid },
      { $pop: { warns: 1 } },
      { new: true }
    )

    if (!updatedUser) {
      return sock.sendMessage(chatJid, {
        text: `ℹ️ @${targetJid.split('@')[0]} no tiene historial de warns.`,
        mentions: [targetJid]
      })
    }

    const remaining = updatedUser.warns.length
    await sock.sendMessage(chatJid, {
      text: `✅ Warn eliminado.\n👤 @${targetJid.split('@')[0]} tiene ${remaining} warn(s) restante(s).`,
      mentions: [targetJid]
    })
  }
}
```

---

### 14.C `src/commands/admin/kick.js`

**Quién puede usarlo:** Admins del grupo únicamente (`adminOnly: true`).
**Propósito:** Expulsar a un usuario del grupo inmediatamente.
**Uso:** Responder un mensaje o mencionar al usuario + `.kick`

```javascript
// src/commands/admin/kick.js
import { getTargetJid } from '../../utils/messageUtils.js'
import { BOT_NUMBER } from '../../config/env.js'

export default {
  name: 'kick',
  aliases: ['expulsar', 'k'],
  category: 'admin',
  adminOnly: true,
  groupOnly: true,
  description: 'Expulsa a un usuario del grupo.',

  execute: async (sock, m, args, context) => {
    const { chatJid, isBotAdmin } = context

    if (!isBotAdmin) {
      return sock.sendMessage(chatJid, {
        text: '⚠️ El bot necesita ser administrador del grupo para expulsar usuarios.'
      })
    }

    const targetJid = getTargetJid(m)
    if (!targetJid) {
      return sock.sendMessage(chatJid, {
        text: '⚠️ Responde a un mensaje del usuario o menciónalo para expulsarlo.'
      })
    }

    // Proteger al bot de expulsarse a sí mismo
    if (targetJid.includes(BOT_NUMBER)) {
      return sock.sendMessage(chatJid, { text: '🤖 No puedo expulsarme a mí mismo.' })
    }

    try {
      // groupParticipantsUpdate lanza excepción si:
      // - El bot no es admin
      // - Se intenta expulsar a un superadmin
      // - El JID objetivo no está en el grupo
      await sock.groupParticipantsUpdate(chatJid, [targetJid], 'remove')
      await sock.sendMessage(chatJid, {
        text: `✅ @${targetJid.split('@')[0]} fue expulsado del grupo.`,
        mentions: [targetJid]
      })
    } catch (e) {
      await sock.sendMessage(chatJid, { text: `❌ No pude expulsar: ${e.message}` })
    }
  }
}
```

---

### 14.D `src/commands/general/tag.js`

**Quién puede usarlo:** Admins del grupo únicamente (por política, `adminOnly: true`).
**Propósito:** Mencionar a TODOS los miembros del grupo en un mensaje. El texto del mensaje NO muestra los @números — la mención es invisible en el cuerpo del texto, pero WhatsApp notifica a todos. Si se cita un mensaje, se reenvía ese mensaje con las menciones.
**Uso:** `.tag [mensaje]` o responder a un mensaje + `.tag`

```javascript
// src/commands/general/tag.js
import { getQuotedText } from '../../utils/messageUtils.js'
import { getAllParticipants } from '../../utils/groupUtils.js'

export default {
  name: 'tag',
  aliases: ['tagall', 'everyone', 'todos'],
  category: 'general',
  adminOnly: true,
  groupOnly: true,
  description: 'Menciona a todos los miembros del grupo sin mostrar @número en el texto.',

  execute: async (sock, m, args, context) => {
    const { chatJid, groupMetadata } = context

    // groupMetadata ya fue obtenido por messageHandler
    // No necesitamos llamar sock.groupMetadata() de nuevo
    const allParticipants = getAllParticipants(groupMetadata)

    // Texto a enviar:
    // 1. Texto pasado como argumento al comando
    // 2. Texto del mensaje citado (reply)
    // 3. Mensaje por defecto
    const quotedText = getQuotedText(m)
    const msgText = args.join(' ').trim() || quotedText || '📢 ¡Atención a todos!'

    // CLAVE: el texto no contiene @número explícitamente.
    // La mención "invisible" se logra pasando los JIDs en la propiedad 'mentions'.
    // WhatsApp notifica a cada persona aunque su número no aparezca en el texto.
    await sock.sendMessage(chatJid, {
      text: msgText,
      mentions: allParticipants
    })
  }
}
```

---

### 14.E `src/commands/admin/tagnoadmin.js`

**Quién puede usarlo:** Admins del grupo únicamente (`adminOnly: true`).
**Propósito:** Mencionar únicamente a los miembros NO admin del grupo. Los admins son excluidos. El texto NO muestra los @números.
**Uso:** `.tagnoadmin [mensaje]` o responder a un mensaje + `.tagnoadmin`

```javascript
// src/commands/admin/tagnoadmin.js
import { getQuotedText } from '../../utils/messageUtils.js'
import { getRegularMemberList } from '../../utils/groupUtils.js'

export default {
  name: 'tagnoadmin',
  aliases: ['tagmembers', 'tagmiembros'],
  category: 'admin',
  adminOnly: true,
  groupOnly: true,
  description: 'Menciona solo a miembros regulares (excluye admins del grupo).',

  execute: async (sock, m, args, context) => {
    const { chatJid, groupMetadata } = context

    // Filtrar: solo miembros que NO son admin ni superadmin
    // En GroupMetadata v7.x: p.admin es 'admin', 'superadmin', o null
    const regularMembers = getRegularMemberList(groupMetadata)

    if (regularMembers.length === 0) {
      return sock.sendMessage(chatJid, {
        text: 'ℹ️ No hay miembros regulares en este grupo (todos son admins).'
      })
    }

    const quotedText = getQuotedText(m)
    const msgText = args.join(' ').trim() || quotedText || '📢 ¡Atención miembros!'

    await sock.sendMessage(chatJid, {
      text: msgText,
      mentions: regularMembers
    })
  }
}
```

---

### 14.F `src/commands/general/ranking.js`

**Quién puede usarlo:** Todos los usuarios.
**Propósito:** Mostrar el ranking de los usuarios más activos del bot basado en el conteo de mensajes.

```javascript
// src/commands/general/ranking.js
import User from '../../database/User.js'

export default {
  name: 'ranking',
  aliases: ['top', 'rank'],
  category: 'general',
  adminOnly: false,
  groupOnly: false,
  description: 'Muestra el top 10 de usuarios más activos.',

  execute: async (sock, m, args, context) => {
    const { chatJid } = context

    // El índice { msgCount: -1 } en el schema hace esta consulta muy rápida
    const topUsers = await User.find({})
      .sort({ msgCount: -1 })
      .limit(10)
      .select('jid pushName msgCount')

    if (topUsers.length === 0) {
      return sock.sendMessage(chatJid, { text: 'ℹ️ Aún no hay datos de actividad.' })
    }

    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟']
    const lines = topUsers.map((u, i) => {
      const name = u.pushName || u.jid.split('@')[0]
      return `${medals[i]} *${name}* — ${u.msgCount} mensajes`
    })

    await sock.sendMessage(chatJid, {
      text: `🏆 *TOP ${topUsers.length} USUARIOS MÁS ACTIVOS*\n\n${lines.join('\n')}`
    })
  }
}
```

---

### 14.G `src/commands/general/perfil.js`

**Quién puede usarlo:** Todos los usuarios.
**Propósito:** Mostrar el perfil completo del usuario: stats, wallet, warns, nivel.

```javascript
// src/commands/general/perfil.js
import User from '../../database/User.js'
import { getTargetJid } from '../../utils/messageUtils.js'
import { WARN_LIMIT } from '../../config/env.js'

export default {
  name: 'perfil',
  aliases: ['profile', 'stats', 'yo'],
  category: 'general',
  adminOnly: false,
  groupOnly: false,
  description: 'Muestra el perfil del usuario.',

  execute: async (sock, m, args, context) => {
    const { chatJid, senderJid, dbUser } = context

    // Permitir ver el perfil de otro usuario si se menciona o se hace reply
    const targetJid = getTargetJid(m) || senderJid

    // Si se consulta el propio perfil, usar dbUser del contexto (ya cargado)
    // Si se consulta otro usuario, buscar en DB
    const user = (targetJid === senderJid && dbUser)
      ? dbUser
      : await User.findOne({ jid: targetJid })

    if (!user) {
      return sock.sendMessage(chatJid, {
        text: `ℹ️ @${targetJid.split('@')[0]} aún no tiene perfil registrado.`,
        mentions: [targetJid]
      })
    }

    const warnBar = '⚠️'.repeat(user.warns.length) + '▪️'.repeat(Math.max(0, WARN_LIMIT - user.warns.length))

    const profileText = [
      `👤 *PERFIL DE @${targetJid.split('@')[0]}*`,
      ``,
      `💬 Mensajes: ${user.msgCount}`,
      `💰 Wallet: ${user.wallet} monedas`,
      `❤️ Vida: ${user.life}/${user.maxLife}`,
      `⭐ Nivel: ${user.level} (${user.xp} XP)`,
      `⚠️ Warns: ${warnBar} (${user.warns.length}/${WARN_LIMIT})`,
      `📅 En el bot desde: ${user.createdAt.toLocaleDateString('es-PE')}`
    ].join('\n')

    await sock.sendMessage(chatJid, {
      text: profileText,
      mentions: [targetJid]
    })
  }
}
```

---

### 14.H `src/commands/rpg/stats.js`

**Quién puede usarlo:** Todos los usuarios.
**Propósito:** Comando base de la carpeta RPG. Muestra las estadísticas RPG extendidas del usuario. Se amplía cuando se implementen los sistemas de juego.

```javascript
// src/commands/rpg/stats.js
import User from '../../database/User.js'

export default {
  name: 'stats',
  aliases: ['estadisticas', 'rpg'],
  category: 'rpg',
  adminOnly: false,
  groupOnly: false,
  isGame: true,
  description: 'Muestra tus estadísticas RPG.',

  execute: async (sock, m, args, context) => {
    const { chatJid, senderJid, dbUser } = context

    const user = dbUser || await User.findOne({ jid: senderJid })

    if (!user) {
      return sock.sendMessage(chatJid, {
        text: '❓ Aún no tienes perfil. Envía un mensaje para crearlo automáticamente.'
      })
    }

    await sock.sendMessage(chatJid, {
      text: [
        `⚔️ *ESTADÍSTICAS RPG*`,
        `👤 ${user.pushName || senderJid.split('@')[0]}`,
        ``,
        `🌟 Nivel: ${user.level}`,
        `✨ XP: ${user.xp}`,
        `❤️ Vida: ${user.life}/${user.maxLife}`,
        `💰 Wallet: ${user.wallet}`
      ].join('\n')
    })
  }
}
```

---

## 15. Buenas Prácticas Obligatorias

### Iterar siempre el array completo en `messages.upsert`

El evento puede entregar más de un mensaje por disparo. Acceder solo a `messages[0]` causa pérdida silenciosa de mensajes. **Siempre usar** `for (const m of messages)`.

### Filtrar `type !== 'notify'`

El tipo `append` se dispara al sincronizar historial al reconectar. Procesarlo causaría que el bot ejecute comandos de mensajes viejos. **Siempre** verificar `if (type !== 'notify') return`.

### No usar `await` en el upsert de msgCount

El incremento del contador es una operación secundaria. Bloquearlo con `await` aumenta la latencia bajo carga. Usar `.catch()` para capturar errores sin bloquear.

### `groupParticipantsUpdate` puede lanzar excepción

Si el bot no es admin del grupo, esta función falla. Todo comando que llame a `groupParticipantsUpdate` debe envolverlo en `try/catch`. El contexto ya provee `isBotAdmin` para verificar antes de intentar.

### Verificar `isBotAdmin` antes de expulsar

Antes de llamar a `groupParticipantsUpdate(chatJid, [jid], 'remove')`, verificar `context.isBotAdmin`. Si el bot no es admin, informar al usuario en lugar de lanzar un error.

### No usar `useMultiFileAuthState` en producción a escala

Para un bot en producción con miles de usuarios, implementar un auth state personalizado que guarde credenciales en MongoDB. Usar `useMultiFileAuthState` como referencia de implementación.

### Manejar el LID correctamente (Baileys v7.x)

En v7.x, el JID del participante puede ser un LID (no un número de teléfono). La clave primaria en MongoDB (`jid`) debe ser el valor de `m.key.participant` o `m.key.remoteJid` directamente — **nunca convertir ni "limpiar" este valor**. Así el usuario siempre es identificado correctamente.

### Protección de spam en `.tag` y `.tagnoadmin`

Mencionar a decenas o cientos de usuarios simultáneamente puede causar baneo del número por WhatsApp. Se mitiga con:
- `adminOnly: true` (solo admins pueden usar estos comandos).
- En expansiones futuras: implementar un cooldown por grupo (ej: 1 uso cada 5 minutos).

### Prefijo configurable desde `.env`

El prefijo nunca está hardcodeado. Siempre se lee desde `config/env.js` → `PREFIX`. Si se desea cambiar el prefijo, solo se modifica `.env` y se reinicia el bot.

### Estructura de commando consistente

Todos los comandos deben tener `name`, `category`, `description` y `execute`. Aunque `adminOnly`, `groupOnly`, `aliases` e `isGame` son opcionales, siempre deben estar declarados explícitamente (con `false` si no aplican) para claridad.

---

## 16. package.json y dependencias

```json
{
  "name": "whatsapp-bot-core",
  "version": "1.0.0",
  "description": "Bot de WhatsApp modular con Baileys v7, MongoDB y soporte RPG",
  "type": "module",
  "engines": {
    "node": ">=17.0.0"
  },
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js"
  },
  "dependencies": {
    "@whiskeysockets/baileys": "^7.0.0-rc.9",
    "@hapi/boom": "^10.0.1",
    "mongoose": "^8.0.0",
    "pino": "^8.0.0",
    "dotenv": "^16.0.0",
    "qrcode": "^1.5.4"
  }
}
```

> **Nota sobre la versión de Node.js:** La documentación oficial de Baileys wiki indica que se requiere Node 17+. Se recomienda usar Node 20 LTS o superior para entornos de producción por su ciclo de soporte a largo plazo.

> **Nota sobre `"type": "module"`:** Este campo es obligatorio. Sin él, Node.js interpreta los archivos como CommonJS y los `import` fallan. Baileys 7.x exporta solo ESM.

---

## 17. README.md del Proyecto

```markdown
# WhatsApp Bot Core

Bot de WhatsApp modular construido con Baileys v7.x y MongoDB.

## Requisitos

- Node.js 17+ (recomendado: Node 20 LTS)
- Cuenta de MongoDB Atlas (tier M0 gratuito)
- Un número de teléfono vinculado a WhatsApp (para el bot)

## Instalación

```bash
git clone <repositorio>
cd whatsapp-bot-core
npm install
cp .env.example .env
# Editar .env con tus valores
```

## Configuración

Edita el archivo `.env`:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PREFIX` | Prefijo de comandos | `.` |
| `BOT_NUMBER` | Número del bot (sin +, con código de país) | `51999999999` |
| `MONGO_URI` | URI de MongoDB Atlas | `mongodb+srv://...` |
| `WARN_LIMIT` | Warns antes del kick automático | `3` |

## Primer uso

```bash
npm start
```

Al iniciar por primera vez (o si se eliminó `auth_info_baileys/`), el bot mostrará un QR en la terminal. Abre WhatsApp en tu teléfono → Dispositivos vinculados → Vincular dispositivo → Escanea el QR.

Una vez escaneado, WhatsApp desconectará brevemente al cliente (comportamiento normal) y el bot reconectará automáticamente mostrando: `✅ Bot conectado a WhatsApp exitosamente.`

## Agregar comandos

1. Crea un archivo `.js` en la carpeta correspondiente dentro de `src/commands/`:
   - `admin/` para comandos de admins de grupo
   - `general/` para comandos de todos los usuarios
   - `rpg/` para comandos de juegos/rol

2. Exporta el objeto de comando siguiendo el estándar (ver PRD, sección 13).

3. Reinicia el bot. `commandLoader.js` carga los comandos automáticamente.

## Estructura

Ver PRD completo para descripción detallada de cada archivo y carpeta.

## Comandos incluidos

| Comando | Alias | Tipo | Descripción |
|---|---|---|---|
| `.warn` | `.w`, `.advertir` | Admin | Advierte a un usuario |
| `.unwarn` | `.uw`, `.perdonar` | Admin | Elimina el último warn |
| `.kick` | `.k`, `.expulsar` | Admin | Expulsa a un usuario |
| `.tag` | `.tagall`, `.todos` | Admin | Menciona a todos |
| `.tagnoadmin` | `.tagmembers` | Admin | Menciona solo a no-admins |
| `.ranking` | `.top`, `.rank` | General | Top usuarios activos |
| `.perfil` | `.profile`, `.yo` | General | Ver perfil de usuario |
| `.stats` | `.rpg` | RPG | Estadísticas RPG |
```

---

## Apéndice — Diagrama de Relación entre Archivos

```
.env
 └─► src/config/env.js
       ├─► src/index.js
       ├─► src/handlers/messageHandler.js
       └─► src/commands/admin/*.js

src/index.js
 ├─► src/database/connection.js ─► MongoDB Atlas
 ├─► src/handlers/commandLoader.js ─► src/commands/**/*.js
 └─► src/handlers/messageHandler.js

src/handlers/messageHandler.js
 ├─► src/utils/messageUtils.js
 ├─► src/utils/groupUtils.js
 ├─► src/database/User.js ─► MongoDB
 └─► command.execute(sock, m, args, context)
       └─► src/commands/**/*.js
             ├─► src/database/User.js ─► MongoDB
             ├─► src/utils/messageUtils.js
             └─► src/utils/groupUtils.js
```

---

*PRD v3.0.0 — Basado en documentación oficial de Baileys wiki (baileys.wiki) y @whiskeysockets/baileys v7.0.0-rc.9 (npm). Última revisión: Abril 2026.*
