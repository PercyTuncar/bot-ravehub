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

    if (targetJid.includes(BOT_NUMBER)) {
      return sock.sendMessage(chatJid, { text: '🤖 No puedo expulsarme a mí mismo.' })
    }

    try {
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