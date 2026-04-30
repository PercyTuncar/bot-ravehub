// src/commands/admin/warn.js
import User from '../../database/User.js'
import { getTargetJid } from '../../utils/messageUtils.js'
import { BOT_NUMBER, WARN_LIMIT, PREFIX } from '../../config/env.js'

export default {
  name: 'warn',
  aliases: ['w', 'advertir'],
  category: 'admin',
  adminOnly: true,
  groupOnly: true,
  description: 'Advierte a un usuario. Al llegar al límite de warns, lo expulsa.',

  execute: async (sock, m, args, context) => {
    const { chatJid, senderJid, isBotAdmin } = context

    const targetJid = getTargetJid(m)
    if (!targetJid) {
      return sock.sendMessage(chatJid, {
        text: `⚠️ Debes responder a un mensaje o mencionar al usuario.\nEjemplo: *${PREFIX}warn @usuario motivo*`
      })
    }

    if (targetJid.includes(BOT_NUMBER)) {
      return sock.sendMessage(chatJid, { text: '🤖 No puedo advertirme a mí mismo.' })
    }

    const reason = args.join(' ').trim() || 'Sin motivo especificado'

    const updatedUser = await User.findOneAndUpdate(
      { jid: targetJid },
      {
        $push: {
          warns: {
            reason,
            adminJid: senderJid,
            chatJid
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

    if (warnCount >= WARN_LIMIT) {
      if (!isBotAdmin) {
        return sock.sendMessage(chatJid, {
          text: `⚠️ @${targetJid.split('@')[0]} alcanzó ${WARN_LIMIT} warns pero el bot no es admin del grupo y no puede expulsarlo.`,
          mentions: [targetJid]
        })
      }

      try {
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