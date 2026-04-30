// src/utils/logger.js
// Utilidad de logging estructurado para consola.
// Muestra cada mensaje recibido con toda su información relevante.

/**
 * Determina el tipo de mensaje según la estructura de WAMessage.
 * Retorna una etiqueta legible del tipo de contenido.
 */
export function getMessageType(m) {
  const msg = m.message
  if (!msg) return 'DESCONOCIDO'

  if (msg.conversation)                    return 'TEXTO'
  if (msg.extendedTextMessage)             return 'TEXTO_EXTENDIDO'
  if (msg.imageMessage)                    return 'IMAGEN'
  if (msg.videoMessage)                    return 'VIDEO'
  if (msg.audioMessage)                    return 'AUDIO'
  if (msg.documentMessage)                 return 'DOCUMENTO'
  if (msg.stickerMessage)                  return 'STICKER'
  if (msg.reactionMessage)                 return 'REACCION'
  if (msg.locationMessage)                 return 'UBICACION'
  if (msg.contactMessage)                  return 'CONTACTO'
  if (msg.pollCreationMessage)             return 'ENCUESTA'
  if (msg.pollUpdateMessage)               return 'VOTO_ENCUESTA'
  if (msg.protocolMessage)                 return 'PROTOCOLO_SISTEMA'
  if (msg.ephemeralMessage)                return 'MENSAJE_EFIMERO'
  if (msg.viewOnceMessage)                 return 'VER_UNA_VEZ'
  return 'OTRO'
}

/**
 * Extrae el texto visible del mensaje.
 */
function extractTextForLog(m) {
  return (
    m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    m.message?.imageMessage?.caption ||
    m.message?.videoMessage?.caption ||
    m.message?.documentMessage?.caption ||
    null
  )
}

/**
 * Normaliza un JID para mostrarlo legible en consola.
 */
function formatJid(jid) {
  if (!jid) return 'desconocido'
  if (jid.endsWith('@g.us'))          return `${jid.replace('@g.us', '')} [GRUPO]`
  if (jid.endsWith('@s.whatsapp.net')) return jid.replace('@s.whatsapp.net', '')
  return jid
}

/**
 * Función principal de logging.
 * Imprime en consola el mensaje formateado con colores ANSI.
 *
 * @param {WAMessage} m - Mensaje de WhatsApp
 * @param {boolean} isCommand - true si el texto del mensaje inicia con el prefijo de comando
 */
export function logMessage(m, isCommand = false) {
  const chatJid   = m.key?.remoteJid || 'desconocido'
  const isGroup   = chatJid.endsWith('@g.us')
  const fromMe    = m.key?.fromMe || false
  const senderJid = isGroup ? m.key?.participant : chatJid
  const msgType   = getMessageType(m)
  const text      = extractTextForLog(m)
  const pushName  = m.pushName || '(sin nombre)'
  const msgId     = m.key?.id || 'sin-id'
  const timestamp = m.messageTimestamp
    ? new Date(Number(m.messageTimestamp) * 1000).toLocaleString('es-PE', {
        hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      })
    : new Date().toLocaleString('es-PE', { hour12: false })

  // Colores ANSI
  const RESET   = '\x1b[0m'
  const BOLD    = '\x1b[1m'
  const DIM     = '\x1b[2m'
  const CYAN    = '\x1b[36m'
  const GREEN   = '\x1b[32m'
  const YELLOW  = '\x1b[33m'
  const MAGENTA = '\x1b[35m'
  const BLUE    = '\x1b[34m'
  const WHITE   = '\x1b[37m'

  const headerColor = fromMe ? MAGENTA : (isGroup ? CYAN : GREEN)
  const origin      = fromMe ? '🤖 BOT (self)' : (isGroup ? '👥 GRUPO' : '💬 DM')

  console.log(`\n${DIM}${'─'.repeat(60)}${RESET}`)
  console.log(`${headerColor}${BOLD}  ✉  NUEVO MENSAJE — ${origin}${RESET}`)
  // ── Timestamp y tipo ─────────────────────────────────────────────────────
  console.log(`${DIM}  🕐 ${timestamp}   📦 Tipo: ${BOLD}${msgType}${RESET}`)

  // ── Indicador de comando ─────────────────────────────────────────────────
  console.log(`${GREEN}  📌 Es comando  : ${isCommand}${RESET}`)

  // ── Remitente ─────────────────────────────────────────────────────────────

  if (isGroup) {
    console.log(`${CYAN}  💬 Grupo     : ${formatJid(chatJid)}${RESET}`)
  } else if (!fromMe) {
    console.log(`${GREEN}  💬 Chat DM   : ${formatJid(chatJid)}${RESET}`)
  }

  if (text) {
    const preview = text.length > 120 ? text.slice(0, 120) + '…' : text
    console.log(`${YELLOW}  📝 Contenido : "${preview}"${RESET}`)
  } else {
    console.log(`${DIM}  📝 Contenido : (sin texto — es ${msgType})${RESET}`)
  }

  const hasQuoted = !!m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  if (hasQuoted) {
    console.log(`${BLUE}  ↩️  Es respuesta a otro mensaje${RESET}`)
  }

  console.log(`${DIM}  🔑 ID msg    : ${msgId}${RESET}`)
}
