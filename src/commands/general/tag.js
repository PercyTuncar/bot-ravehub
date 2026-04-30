// src/commands/general/tag.js
// Menciona a todos los miembros del grupo.
// Preserva el formato (negritas, enlaces, saltos, viñetas) del mensaje citado.
// Reenvía multimedia con caption.
// Solo admins del grupo pueden usarlo.

import { getAllParticipants } from '../../utils/groupUtils.js'

export default {
  name: 'tag',
  aliases: ['tagall', 'everyone', 'todos'],
  category: 'general',
  adminOnly: true,
  groupOnly: true,
  description: 'Menciona a todos los miembros conservando formato completo (texto, multimedia).',

  execute: async (sock, m, args, context) => {
    const { chatJid, groupMetadata } = context

    const allParticipants = getAllParticipants(groupMetadata)

    if (allParticipants.length === 0) {
      return sock.sendMessage(chatJid, {
        text: 'ℹ️ No hay participantes en este grupo.'
      })
    }

    const quotedMessage = m.message?.extendedTextMessage?.contextInfo?.quotedMessage

    if (quotedMessage) {
      await this.handleQuoted(sock, chatJid, quotedMessage, allParticipants)
    } else {
      const msgText = args.join(' ').trim() || '📢 ¡Atención a todos!'

      await sock.sendMessage(chatJid, {
        text: msgText,
        mentions: allParticipants
      })
    }
  },

  async handleQuoted(sock, chatJid, quotedMsg, mentions) {
    // CASO 1: TEXTO (conversation o extendedTextMessage)
    if (quotedMsg.conversation || quotedMsg.extendedTextMessage) {
      const originalText = quotedMsg.extendedTextMessage?.text || quotedMsg.conversation || ''

      // Enviar como texto plano con menciones (preserva saltos, viñetas, negritas, enlaces)
      await sock.sendMessage(chatJid, {
        text: originalText,
        mentions: mentions
      })
      return
    }

    // CASO 2: IMAGEN
    if (quotedMsg.imageMessage) {
      const { buffer } = await this.downloadMedia(quotedMsg.imageMessage)
      const caption = quotedMsg.imageMessage.caption || '📢 Atención a todos:'
      await sock.sendMessage(chatJid, {
        image: buffer,
        caption: caption,
        mentions: mentions
      })
      return
    }

    // CASO 3: VIDEO
    if (quotedMsg.videoMessage) {
      const { buffer } = await this.downloadMedia(quotedMsg.videoMessage)
      const caption = quotedMsg.videoMessage.caption || '📢 Atención a todos:'
      await sock.sendMessage(chatJid, {
        video: buffer,
        caption: caption,
        mentions: mentions
      })
      return
    }

    // CASO 4: DOCUMENTO
    if (quotedMsg.documentMessage) {
      const { buffer } = await this.downloadMedia(quotedMsg.documentMessage)
      const fileName = quotedMsg.documentMessage.fileName || 'documento'
      await sock.sendMessage(chatJid, {
        document: buffer,
        fileName: fileName,
        mimetype: quotedMsg.documentMessage.mimetype || 'application/pdf',
        caption: quotedMsg.documentMessage.caption || '📢 Atención a todos:',
        mentions: mentions
      })
      return
    }

    // CASO 5: AUDIO
    if (quotedMsg.audioMessage) {
      const { buffer } = await this.downloadMedia(quotedMsg.audioMessage)
      const caption = quotedMsg.audioMessage.caption || '📢 Atención a todos:'
      await sock.sendMessage(chatJid, {
        audio: buffer,
        ptt: quotedMsg.audioMessage.ptt || false,
        caption: caption,
        mentions: mentions
      })
      return
    }

    // Sticker u otros
    await sock.sendMessage(chatJid, {
      text: '📢 ¡Atención a todos!',
      mentions: mentions
    })
  },

  // Descarga buffer desde un mensaje multimedia (por URL)
  async downloadMedia(mediaMsg) {
    const url = mediaMsg.url || mediaMsg.downloadUrl
    if (!url) {
      throw new Error('No hay URL disponible para descargar el media')
    }

    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    return { buffer }
  }
}
