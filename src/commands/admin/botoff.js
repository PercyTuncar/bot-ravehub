// src/commands/admin/botoff.js
// Desactiva el bot en un grupo específico por ID.
// Solo ejecutable desde el DM del bot (dueño).

import Group from '../../database/Group.js'

export default {
  name: 'botoff',
  aliases: ['desactivar', 'disable'],
  category: 'admin',
  adminOnly: false,   // Se ejecuta en DM, verificación interna de isBotOwner
  groupOnly: false,
  description: 'Desactiva el bot en un grupo (por ID). Solo DM del bot.',

  execute: async (sock, m, args, context) => {
    const { chatJid, isGroup, isBotOwner } = context

    if (isGroup) {
      return sock.sendMessage(chatJid, {
        text: '⛔ Este comando solo puede ejecutarse en el chat privado del bot (DM).'
      })
    }

    if (!isBotOwner) {
      return sock.sendMessage(chatJid, {
        text: '⛔ Solo el dueño del bot puede usar este comando.'
      })
    }

    let groupJid = args[0]

    if (!groupJid) {
      const quotedJid = m.message?.extendedTextMessage?.contextInfo?.participant ||
                        m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.key?.remoteJid
      if (quotedJid) groupJid = quotedJid
    }

    if (!groupJid) {
      return sock.sendMessage(chatJid, {
        text: `⚠️ Uso: ${process.env.PREFIX || '.'}botoff <grupo_id>\n\nEjemplo:\n.botoff 120363012345678901@g.us\n\nO responde a un mensaje del grupo con .botoff`
      })
    }

    if (!groupJid.includes('@g.us')) {
      return sock.sendMessage(chatJid, {
        text: '❌ El ID debe ser un JID de grupo (termina en @g.us).'
      })
    }

    try {
      const group = await Group.findOneAndUpdate(
        { jid: groupJid },
        { $set: { active: false } },
        { upsert: true, new: true }
      )

      let groupName = group.name || groupJid
      try {
        const meta = await sock.groupMetadata(groupJid)
        groupName = meta.subject || groupJid
        if (meta.subject && meta.subject !== group.name) {
          group.name = meta.subject
          await group.save()
        }
      } catch (e) {
        // Si el bot ya no está en el grupo, groupMetadata fallará
      }

      await sock.sendMessage(chatJid, {
        text: `✅ Bot *DESACTIVADO* en el grupo:\n\n📌 *Nombre:* ${groupName}\n🔑 *ID:* \`${groupJid}\`\n📊 Estado: Apagado\n\n❌ El bot ya no responderá a comandos en este grupo.`
      })

    } catch (error) {
      console.error('Error en botoff:', error)
      await sock.sendMessage(chatJid, {
        text: `❌ Error: ${error.message}`
      })
    }
  }
}
