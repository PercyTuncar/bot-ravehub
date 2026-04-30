// src/commands/admin/boton.js
// Activa el bot en un grupo específico por ID.
// Solo ejecutable desde el DM del bot (dueño).

import Group from '../../database/Group.js'

export default {
  name: 'boton',
  aliases: ['activar', 'enable'],
  category: 'admin',
  adminOnly: false,   // Se ejecuta en DM, verificación interna de isBotOwner
  groupOnly: false,
  description: 'Activa el bot en un grupo (por ID). Solo DM del bot.',

  execute: async (sock, m, args, context) => {
    const { chatJid, isGroup, isBotOwner } = context

    // Solo en DM
    if (isGroup) {
      return sock.sendMessage(chatJid, {
        text: '⛔ Este comando solo puede ejecutarse en el chat privado del bot (DM).'
      })
    }

    // Solo el dueño (incluye auto-ejecución)
    if (!isBotOwner) {
      return sock.sendMessage(chatJid, {
        text: '⛔ Solo el dueño del bot puede usar este comando.'
      })
    }

    // Obtener ID del grupo desde args o reply
    let groupJid = args[0]

    // Si no hay args, buscar en reply (contexto del mensaje)
    if (!groupJid) {
      const quotedJid = m.message?.extendedTextMessage?.contextInfo?.participant ||
                        m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.key?.remoteJid
      if (quotedJid) groupJid = quotedJid
    }

    if (!groupJid) {
      return sock.sendMessage(chatJid, {
        text: `⚠️ Uso: ${process.env.PREFIX || '.'}boton <grupo_id>\n\nEjemplo:\n.boton 120363012345678901@g.us\n\nO responde a un mensaje del grupo con .boton`
      })
    }

    // Validar formato JID de grupo
    if (!groupJid.includes('@g.us')) {
      return sock.sendMessage(chatJid, {
        text: '❌ El ID debe ser un JID de grupo (termina en @g.us).'
      })
    }

    try {
      // Upsert: crear o actualizar el grupo como activo
      const group = await Group.findOneAndUpdate(
        { jid: groupJid },
        { $set: { active: true } },
        { upsert: true, new: true }
      )

      // Obtener metadata actualizada para mostrar nombre
      let groupName = group.name || groupJid
      try {
        const meta = await sock.groupMetadata(groupJid)
        groupName = meta.subject || groupJid
        // Actualizar nombre en DB si cambió
        if (meta.subject && meta.subject !== group.name) {
          group.name = meta.subject
          await group.save()
        }
      } catch (e) {
        // Si no se puede obtener metadata, se usa el JID
      }

      await sock.sendMessage(chatJid, {
        text: `✅ Bot *ACTIVADO* en el grupo:\n\n📌 *Nombre:* ${groupName}\n🔑 *ID:* \`${groupJid}\`\n📊 Estado: Encendido`
      })

    } catch (error) {
      console.error('Error en boton:', error)
      await sock.sendMessage(chatJid, {
        text: `❌ Error: ${error.message}`
      })
    }
  }
}
