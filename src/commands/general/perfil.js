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

    const targetJid = getTargetJid(m) || senderJid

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