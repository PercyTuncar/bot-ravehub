// src/utils/messageUtils.js
// Helpers para extraer información de mensajes WAMessage de Baileys v7.x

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

export function getSenderJid(m) {
  // En Baileys v7:
  // - Para grupos: participant es el JID del remitente
  // - Para DM: participant puede estar presente (es el remitente), remoteJid es el chat
  // - Si fromMe: el bot es el remitente → devolvemos el JID del bot (pero se obtiene de sock, no del mensaje)
  // Nota: esta función se llama sin acceso a sock, por eso para fromMe se debe usar fallback
  const participant = m.key?.participant
  const remoteJid = m.key?.remoteJid
  const fromMe = m.key?.fromMe

  if (fromMe) {
    // Para mensajes self, participant puede no estar; se interpreta como remitente el bot
    // Pero sin sock, no podemos obtener el JID exacto. Se usa remoteJid como fallback.
    return participant || remoteJid
  }

  // Si no es self:
  // - En grupo: participant es el remitente
  // - En DM: participant puede ser el remitente, si no está se usa remoteJid
  return participant || remoteJid
}

export function getSenderJidAlt(m) {
  const isGroup = m.key?.remoteJid?.endsWith('@g.us')
  return isGroup ? m.key?.participantAlt : m.key?.remoteJidAlt
}

export function getTargetJid(m) {
  const quotedParticipant = m.message?.extendedTextMessage?.contextInfo?.participant
  if (quotedParticipant) return quotedParticipant

  const mentions = m.message?.extendedTextMessage?.contextInfo?.mentionedJid
  if (mentions?.length > 0) return mentions[0]

  return null
}

export function getQuotedText(m) {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  return (
    quoted?.conversation ||
    quoted?.extendedTextMessage?.text ||
    null
  )
}