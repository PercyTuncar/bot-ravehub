// src/commands/general/ranking.js
import User from '../../database/User.js'

export default {
  name: 'ranking',
  aliases: ['top', 'rank'],
  category: 'general',
  adminOnly: false,
  groupOnly: false,
  description: 'Muestra el top 10 de usuarios más activos.',

  execute: async (sock, m, args, context) => {
    const { chatJid } = context

    const topUsers = await User.find({})
      .sort({ msgCount: -1 })
      .limit(10)
      .select('jid pushName msgCount')

    if (topUsers.length === 0) {
      return sock.sendMessage(chatJid, { text: 'ℹ️ Aún no hay datos de actividad.' })
    }

    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟']
    const lines = topUsers.map((u, i) => {
      const name = u.pushName || u.jid.split('@')[0]
      return `${medals[i]} *${name}* — ${u.msgCount} mensajes`
    })

    await sock.sendMessage(chatJid, {
      text: `🏆 *TOP ${topUsers.length} USUARIOS MÁS ACTIVOS*\n\n${lines.join('\n')}`
    })
  }
}