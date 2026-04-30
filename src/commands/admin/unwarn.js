// src/commands/admin/unwarn.js
import User from '../../database/User.js'
import { getTargetJid } from '../../utils/messageUtils.js'

export default {
  name: 'unwarn',
  aliases: ['uw', 'perdonar'],
  category: 'admin',
  adminOnly: true,
  groupOnly: true,
  description: 'Elimina el warn más reciente de un usuario.',

  execute: async (sock, m, args, context) => {
    const { chatJid } = context

    const targetJid = getTargetJid(m)
    if (!targetJid) {
      return sock.sendMessage(chatJid, {
        text: '⚠️ Responde a un mensaje del usuario o menciónalo para eliminar su warn.'
      })
    }

    const updatedUser = await User.findOneAndUpdate(
      { jid: targetJid },
      { $pop: { warns: 1 } },
      { new: true }
    )

    if (!updatedUser) {
      return sock.sendMessage(chatJid, {
        text: `ℹ️ @${targetJid.split('@')[0]} no tiene historial de warns.`,
        mentions: [targetJid]
      })
    }

    const remaining = updatedUser.warns.length
    await sock.sendMessage(chatJid, {
      text: `✅ Warn eliminado.\n👤 @${targetJid.split('@')[0]} tiene ${remaining} warn(s) restante(s).`,
      mentions: [targetJid]
    })
  }
}