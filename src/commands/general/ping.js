// src/commands/general/ping.js
// Comando de verificación de vida del bot.
// Mide la latencia real: tiempo entre timestamp del mensaje y la respuesta.

import { BOT_NUMBER, PREFIX, NODE_ENV } from '../../config/env.js'

export default {
  name: 'ping',
  aliases: ['p', 'vivo', 'test'],
  category: 'general',
  adminOnly: false,
  groupOnly: false,
  isGame: false,
  description: 'Verifica si el bot está activo y muestra la latencia de respuesta.',

  execute: async (sock, m, args, context) => {
    const { chatJid } = context

    // Calcular latencia: diferencia entre ahora y timestamp del mensaje recibido
    const msgTimestampMs = Number(m.messageTimestamp) * 1000
    const latencyMs      = Date.now() - msgTimestampMs

    // Clasificar visualmente
    let latencyLabel
    if (latencyMs < 500)        latencyLabel = '🟢 Excelente'
    else if (latencyMs < 1500)  latencyLabel = '🟡 Normal'
    else if (latencyMs < 4000)  latencyLabel = '🟠 Lenta'
    else                        latencyLabel = '🔴 Muy lenta'

    // Uptime del proceso
    const uptimeSeg = Math.floor(process.uptime())
    const horas     = Math.floor(uptimeSeg / 3600)
    const minutos   = Math.floor((uptimeSeg % 3600) / 60)
    const segundos  = uptimeSeg % 60
    const uptimeStr = `${horas}h ${minutos}m ${segundos}s`

    // Memoria usage (heap)
    const memMb = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)

    // Hora actual
    const ahora = new Date().toLocaleString('es-PE', {
      hour12: false,
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    })

    const respuesta = [
      `🏓 *Pong!*`,
      ``,
      `📊 *Estado del bot:*`,
      `• ⚡ Latencia    : ${latencyMs}ms — ${latencyLabel}`,
      `• ⏱️  Uptime      : ${uptimeStr}`,
      `• 💾 Memoria     : ${memMb} MB`,
      `• 🕐 Hora actual : ${ahora}`,
      `• ⚙️  Prefijo     : ${PREFIX}`,
      `• 🌐 Entorno     : ${NODE_ENV}`
    ].join('\n')

    await sock.sendMessage(chatJid, { text: respuesta })
  }
}
