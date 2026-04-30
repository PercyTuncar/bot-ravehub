// src/commands/rpg/stats.js
import User from '../../database/User.js'

export default {
  name: 'stats',
  aliases: ['estadisticas', 'rpg'],
  category: 'rpg',
  adminOnly: false,
  groupOnly: false,
  isGame: true,
  description: 'Muestra tus estadísticas RPG.',

  execute: async (sock, m, args, context) => {
    const { chatJid, senderJid, dbUser } = context

    const user = dbUser || await User.findOne({ jid: senderJid })

    if (!user) {
      return sock.sendMessage(chatJid, {
        text: '❓ Aún no tienes perfil. Envía un mensaje para crearlo automáticamente.'
      })
    }

    await sock.sendMessage(chatJid, {
      text: [
        `⚔️ *ESTADÍSTICAS RPG*`,
        `👤 ${user.pushName || senderJid.split('@')[0]}`,
        ``,
        `🌟 Nivel: ${user.level}`,
        `✨ XP: ${user.xp}`,
        `❤️ Vida: ${user.life}/${user.maxLife}`,
        `💰 Wallet: ${user.wallet}`
      ].join('\n')
    })
  }
}