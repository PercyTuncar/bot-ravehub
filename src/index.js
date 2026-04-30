// src/index.js
// FIX DNS para Windows: Node.js 17+ en Windows tiene problemas con consultas SRV
// Estrategia: forzar uso de DNS públicos (Google DNS) en lugar del DNS del sistema
import dns from 'node:dns'
dns.setDefaultResultOrder('ipv4first')
dns.setServers(['8.8.8.8', '8.8.4.4'])  // Google DNS — alternativas: ['1.1.1.1', '1.0.0.1'] (Cloudflare)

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
import { BOT_NUMBER, PREFIX, NODE_ENV } from './config/env.js'

const commands = await loadCommands()
await connectDB()

async function connectToWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys')

  const { version, isLatest } = await fetchLatestBaileysVersion()
  console.log(`Usando WA v${version.join('.')}, isLatest: ${isLatest}`)

  const logger = P({ level: 'silent' })

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    logger,
    getMessage: async (key) => {
      return undefined
    }
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      console.log('\n📱 Escanea este QR con WhatsApp en tu teléfono:\n')
      console.log(await QRCode.toString(qr, { type: 'terminal', small: true }))
    }

    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error)?.output?.statusCode

      const noReconnectCodes = [
        DisconnectReason.loggedOut,
        DisconnectReason.connectionReplaced,
        DisconnectReason.badSession
      ]

      if (noReconnectCodes.includes(statusCode)) {
        console.error(`❌ Sesión terminada permanentemente (código ${statusCode}).`)
        console.error('Elimina la carpeta auth_info_baileys/ y reinicia el bot.')
        process.exit(1)
      } else {
        console.log(`🔄 Reconectando... (código ${statusCode})`)
        connectToWhatsApp()
      }
    } else if (connection === 'open') {
      console.log('✅ Bot conectado a WhatsApp exitosamente.')

      if (sock.user?.id && !sock.user.id.includes(BOT_NUMBER)) {
        console.error(`❌ ATENCIÓN: El número autenticado (${sock.user.id}) no coincide con BOT_NUMBER (${BOT_NUMBER}).`)
        console.error('Si es intencional, actualiza BOT_NUMBER en .env. Si no, borra auth_info_baileys/ y reescanea.')
      }

      // ── Notificación de conexión al DM del bot ────────────────────────────
      const botDmJid = `${BOT_NUMBER}@s.whatsapp.net`
      const ahora = new Date().toLocaleString('es-PE', {
        hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      })
      const uptime = process.uptime()
      const segundos = Math.floor(uptime % 60)
      const minutos  = Math.floor((uptime / 60) % 60)

      const mensajeConexion = [
        `╔═══════════════════════════╗`,
        `║   🟢  BOT CONECTADO       ║`,
        `╚═══════════════════════════╝`,
        ``,
        `✅ *Conexión establecida correctamente.*`,
        ``,
        `📋 *Detalles de la sesión:*`,
        `• 🕐 Hora de conexión : ${ahora}`,
        `• 📱 Número del bot   : +${BOT_NUMBER}`,
        `• ⚙️  Prefijo activo   : ${PREFIX}`,
        `• ⏱️  Tiempo arranque   : ${minutos}m ${segundos}s`,
        `• 🌐 Entorno          : ${NODE_ENV}`,
        ``,
        `_El bot está listo para recibir comandos._`
      ].join('\n')

      setTimeout(async () => {
        try {
          await sock.sendMessage(botDmJid, { text: mensajeConexion })
          console.log(`📨 Notificación de conexión enviada al DM del bot.`)
        } catch (e) {
          console.error(`⚠️  No se pudo enviar la notificación de conexión: ${e.message}`)
        }
      }, 1500)
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return

    for (const m of messages) {
      await messageHandler(sock, m, commands)
    }
  })

  return sock
}

connectToWhatsApp()