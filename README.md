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

```
src/
├── commands/
│   ├── admin/      → Comandos exclusivos de admins
│   ├── general/    → Comandos para todos
│   └── rpg/        → Juegos/rol
├── config/
│   └── env.js      → Variables de entorno
├── database/
│   ├── connection.js
│   ├── User.js
│   └── Group.js
├── handlers/
│   ├── commandLoader.js
│   └── messageHandler.js
├── utils/
│   ├── messageUtils.js
│   └── groupUtils.js
└── index.js        → Punto de entrada
```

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
| `.ping` | `.p`, `.vivo`, `.test` | General | Verificar estado del bot y latencia |
| `.stats` | `.rpg` | RPG | Estadísticas RPG |
| `.grouplist` | `.grupos` | Admin (DM) | Listar grupos donde el bot está agregado |
| `.boton` | `.activar` | Admin (DM) | Activar el bot en un grupo específico |
| `.botoff` | `.desactivar` | Admin (DM) | Desactivar el bot en un grupo específico |

## Logging y monitoreo

### Logger de mensajes en consola

Cada mensaje que recibe el bot se imprime en consola con colores y formato estructurado:

```
────────────────────────────────────────────────────────────
  ✉  NUEVO MENSAJE — 👥 GRUPO
  🕐 27/04/2026, 14:35:22   📦 Tipo: TEXTO
  📌 Es comando  : true          ← true si empieza con el prefijo
  👤 Remitente : Carlos (51987654321)
  💬 Grupo     : 120363012345678901 [GRUPO]
  📝 Contenido : ".warn @usuario spam"
  ↩️  Es respuesta a otro mensaje    (solo si es reply)
  🔑 ID msg    : 3EB0ABC123DEF456
────────────────────────────────────────────────────────────
```
────────────────────────────────────────────────────────────
  ✉  NUEVO MENSAJE — 👥 GRUPO
  🕐 27/04/2026, 14:35:22   📦 Tipo: TEXTO
  👤 Remitente : Carlos (51987654321)
  💬 Grupo     : 120363012345678901 [GRUPO]
  📝 Contenido : ".warn @usuario spam"
  ↩️  Es respuesta a otro mensaje    (solo si es reply)
  🔑 ID msg    : 3EB0ABC123DEF456
────────────────────────────────────────────────────────────
```

Los colores indican el origen:
- **Cian** → Mensaje de grupo
- **Verde** → Mensaje privado (DM)
- **Magenta** → Mensaje enviado por el propio bot (self)

El logger está activo por defecto en todos los entornos. Para desactivarlo, agrega `LOG_MESSAGES=false` en `.env`.

### Notificación de conexión

Cuando el bot se conecta a WhatsApp exitosamente, envía automáticamente un mensaje a su propio número (DM) con detalles de la sesión:

```
╔═══════════════════════════╗
║   🟢  BOT CONECTADO       ║
╚═══════════════════════════╝

✅ Conexión establecida correctamente.

📋 Detalles de la sesión:
• 🕐 Hora de conexión : 27/04/2026, 14:30:05
• 📱 Número del bot   : +51999999999
• ⚙️  Prefijo activo   : .
• ⏱️  Tiempo arranque   : 0m 3s
• 🌐 Entorno          : production

El bot está listo para recibir comandos.
```

Esto te permite saber cuándo el bot se reinició (ej: después de una caída) sin need de revisar logs de servidor.

### Comando `.ping`

Verifica que el bot esté respondiendo y muestra métricas en tiempo real:

```
🏓 Pong!

📊 Estado del bot:
• ⚡ Latencia    : 312ms — 🟢 Excelente
• ⏱️  Uptime      : 2h 14m 38s
• 💾 Memoria     : 87.4 MB
• 🕐 Hora actual : 14:35:22
• ⚙️  Prefijo     : .
• 🌐 Entorno     : production
```

La latencia se mide desde que WhatsApp entrega el mensaje hasta que el bot responde.

## Activación y desactivación por grupo

El bot puede encenderse o apagarse en grupos individuales mediante comandos exclusivos del dueño (solo en DM del bot).

### `.grouplist` — Listar grupos

Muestra todos los grupos donde el bot está agregado, con detalles completos (ID, nombre, miembros, si es admin, descripción, fecha de creación). Solo ejecutable desde el chat privado del bot.

### `.boton <id>` — Activar bot

Activa el bot en un grupo específico (por JID). El bot comenzará a responder comandos en ese grupo.

```
.boton 120363012345678901@g.us
```

### `.botoff <id>` — Desactivar bot

Desactiva el bot en un grupo. El bot dejará de responder a cualquier comando en ese grupo (pero seguirá activo en otros grupos).

```
.botoff 120363012345678901@g.us
```

**Notas:**
- El ID del grupo se obtiene con `.grouplist` o respondiendo a un mensaje del grupo con `.boton`/`.botoff`.
- El bot **solo guarda mensajes en la base de datos cuando es administrador del grupo** y el grupo está activo.
- Para reactivar un grupo, usa `.boton` nuevamente.
- El estado de activación se guarda en la colección `groups` de MongoDB.

## Notas técnicas

- Baileys v7.x requiere Node 17+ y ESM puro (`"type": "module"` en package.json).
- Se usa `useMultiFileAuthState` para demo; para producción a escalar, implementar auth state en MongoDB.
- El sistema LID de WhatsApp v7.x se maneja automáticamente con `getSenderJid()` y `getSenderJidAlt()`.
- Los warns almacenan motivo, admin responsable, chat y fecha. Al alcanzar `WARN_LIMIT` se expulsa automáticamente.
- **El bot puede ejecutar sus propios comandos (self-execution).** Los mensajes enviados desde el número del bot son procesados normalmente.
- **Los mensajes solo se guardan en la base de datos si el bot es administrador del grupo** (excepto en chats privados, que siempre se guardan).

## Solución de problemas

### Error: `querySrv ECONNREFUSED` al conectar a MongoDB en Windows

Este es un **bug conocido del driver de MongoDB en Windows** con Node.js (incluso v20 LTS). El resolvedor DNS falla al consultar registros SRV (`mongodb+srv://`).

**Solución rápida:** Usa una URI **NO-SRV** (ver sección [Solucion MongoDB Windows](#solucion-mongodb-windows)).

### Solución MongoDB Windows

La forma más confiable de resolver el error de conexión a MongoDB en Windows es:

1. Ve a MongoDB Atlas → Connect → **Cambia "SRV" a "No"**
2. Copia la URI `mongodb://...` que genera (contiene 3 hosts separados por comas)
3. Reemplaza `MONGO_URI` en tu `.env` con esa cadena completa
4. Reinicia el bot

Guía detallada: [SOLUCION_MONGODB_WINDOWS.md](./SOLUCION_MONGODB_WINDOWS.md)