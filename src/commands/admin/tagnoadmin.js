// src/commands/admin/tagnoadmin.js
// Menciona solo a miembros regulares (excluye admins).
// Puede ser usado por el dueño del bot en cualquier grupo.
// Preserva formato y multimedia.

import { getQuotedText } from '../../utils/messageUtils.js'
import { getRegularMemberList } from '../../utils/groupUtils.js'
import { BOT_NUMBER } from '../../config/env.js'

export default {
  name: 'tagnoadmin',
  aliases: ['tagmembers', 'tna'],
  category: 'admin',
  adminOnly: false,
  groupOnly: true,
  description: 'Menciona solo a miembros regulares. Preserva formato de mensajes citados.',

  execute: async (sock, m, args, context) => {
    const { chatJid, groupMetadata, senderJid } = context

    // Calcular isBotOwner localmente
    const botJid = sock.user?.id || `${BOT_NUMBER}@s.whatsapp.net`
    const cleanNum = (str) => (str || '').replace(/\D/g, '')
    const senderNum = cleanNum(senderJid)
    const isBotOwner = senderJid === botJid || senderNum === cleanNum(BOT_NUMBER) || m.key?.fromMe

    if (!isBotOwner) {
      return sock.sendMessage(chatJid, {
        text: '⛔ Solo el dueño del bot puede usar este comando.'
      })
    }

    const regularMembers = getRegularMemberList(groupMetadata)

    if (regularMembers.length === 0) {
      return sock.sendMessage(chatJid, {
        text: 'ℹ️ No hay miembros regulares en este grupo (todos son admins).'
      })
    }

    const quotedMessage = m.message?.extendedTextMessage?.contextInfo?.quotedMessage

    if (quotedMessage) {
      await this.handleQuoted(sock, chatJid, quotedMessage, regularMembers)
    } else {
      const msgText = args.join(' ').trim() || getQuotedText(m) || '📢 ¡Atención miembros!'

      await sock.sendMessage(chatJid, {
        text: msgText,
        mentions: regularMembers
      })
    }
  },

  async handleQuoted(sock, chatJid, quotedMsg, mentions) {
    // Texto
    if (quotedMsg.conversation || quotedMsg.extendedTextMessage) {
      const originalText = quotedMsg.extendedTextMessage?.text || quotedMsg.conversation || ''

      await sock.sendMessage(chatJid, {
        text: originalText,
        mentions: mentions
      })
      return
    }

    // Imagen
    if (quotedMsg.imageMessage) {
      const { buffer, mimetype } = await this.downloadMedia(quotedMsg.imageMessage)
      const caption = quotedMsg.imageMessage.caption || '📢 Atención miembros:'
      await sock.sendMessage(chatJid, {
        image: buffer,
        caption: caption,
        mentions: mentions
      })
      return
    }

    // Video
    if (quotedMsg.videoMessage) {
      const { buffer, mimetype } = await this.downloadMedia(quotedMsg.videoMessage)
      const caption = quotedMsg.videoMessage.caption || '📢 Atención miembros:'
      await sock.sendMessage(chatJid, {
        video: buffer,
        caption: caption,
        mentions: mentions
      })
      return
    }

    // Documento
    if (quotedMsg.documentMessage) {
      const { buffer, mimetype } = await this.downloadMedia(quotedMsg.documentMessage)
      const fileName = quotedMsg.documentMessage.fileName || 'documento'
      await sock.sendMessage(chatJid, {
        document: buffer,
        fileName: fileName,
        mimetype: mimetype || 'application/pdf',
        caption: quotedMsg.documentMessage.caption || '📢 Atención miembros:',
        mentions: mentions
      })
      return
    }

    // Audio
    if (quotedMsg.audioMessage) {
      const { buffer, mimetype } = await this.downloadMedia(quotedMsg.audioMessage)
      const caption = quotedMsg.audioMessage.caption || '📢 Atención miembros:'
      await sock.sendMessage(chatJid, {
        audio: buffer,
        mimetype: mimetype || 'audio/mp4',
        ptt: quotedMsg.audioMessage.ptt || false,
        caption: caption,
        mentions: mentions
      })
      return
    }

    // Otro tipo
    await sock.sendMessage(chatJid, {
      text: '📢 ¡Atención miembros!',
      mentions: mentions
    })
  },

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

    let mimetype = mediaMsg.mimetype
    if (!mimetype) {
      const typeMap = {
        image: 'image/jpeg',
        video: 'video/mp4',
        document: 'application/pdf',
        audio: 'audio/mp4'
      }
      mimetype = typeMap[mediaMsg.type] || 'application/octet-stream'
    }

    return { buffer, mimetype }
  }
}
