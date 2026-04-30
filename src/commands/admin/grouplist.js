// src/commands/admin/grouplist.js
// Muestra TODOS los grupos donde el bot está agregado.
// Indica si el bot es admin, si está en DB, y si está activo.
// Solo ejecutable desde el DM del bot.

import { BOT_NUMBER } from '../../config/env.js'
import Group from '../../database/Group.js'

export default {
  name: 'grouplist',
  aliases: ['grupos', 'listgroups', 'misgrupos'],
  category: 'admin',
  adminOnly: false,
  groupOnly: false,
  description: 'Lista todos los grupos donde el bot está agregado (solo DM del bot).',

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

    try {
      // Obtener JIDs de grupos donde el bot está
      let groupJids = []
      if (typeof sock.groupFetchAllParticipating === 'function') {
        const result = await sock.groupFetchAllParticipating()
        groupJids = Object.keys(result)
      } else if (typeof sock.groupFetchAllRecent === 'function') {
        const map = await sock.groupFetchAllRecent()
        groupJids = Array.from(map.keys())
      } else {
        console.warn('No hay método para obtener grupos desde Baileys')
      }

      // Si no hay groups desde Baileys, usar solo DB
      if (groupJids.length === 0) {
        const dbGroups = await Group.find({})
        groupJids = dbGroups.map(g => g.jid)
      }

      groupJids = [...new Set(groupJids.filter(Boolean))]

      if (groupJids.length === 0) {
        return sock.sendMessage(chatJid, {
          text: '📭 El bot no está en ningún grupo.'
        })
      }

      // Datos del bot
      const botJid = sock.user?.id || `${BOT_NUMBER}@s.whatsapp.net`
      const cleanNum = (str) => (str || '').replace(/\D/g, '')
      const botNum = cleanNum(BOT_NUMBER)

      // Obtener DB map
      const dbGroups = await Group.find({})
      const dbGroupMap = new Map(dbGroups.map(g => [g.jid, g]))

      const gruposInfo = []

      for (const jid of groupJids) {
        let meta
        try {
          meta = await sock.groupMetadata(jid)
        } catch (e) {
          const dbDoc = dbGroupMap.get(jid)
          if (dbDoc) {
            meta = {
              id: jid,
              subject: dbDoc.name || 'Sin nombre',
              participants: [],
              owner: '',
              creation: undefined
            }
          } else {
            continue
          }
        }

        // Determinar si el bot es admin (múltiples métodos)
        let botIsAdmin = false

        // Método A: groupGetAdmins (lista oficial)
        if (typeof sock.groupGetAdmins === 'function') {
          try {
            const adminJids = await sock.groupGetAdmins(jid)
            if (adminJids.some(aj => aj === botJid || cleanNum(aj) === botNum)) {
              botIsAdmin = true
            }
          } catch (e) {
            // ignorar
          }
        }

        // Método B: groupGetParticipants (lista completa)
        if (!botIsAdmin && typeof sock.groupGetParticipants === 'function') {
          try {
            const participants = await sock.groupGetParticipants(jid)
            const botP = participants.find(p => {
              const pid = p.id || p.phoneNumber || ''
              return pid === botJid || cleanNum(pid) === botNum
            })
            if (botP && (botP.admin === 'admin' || botP.admin === 'superadmin' || botP.admin === true)) {
              botIsAdmin = true
            }
          } catch (e) {
            // ignorar
          }
        }

        // Método C: participants de meta
        if (!botIsAdmin) {
          const participants = meta.participants || []
          const botP = participants.find(p => {
            const pid = p.id || p.phoneNumber || ''
            return pid === botJid || cleanNum(pid) === botNum
          })
          if (botP && (botP.admin === 'admin' || botP.admin === 'superadmin' || botP.admin === true)) {
            botIsAdmin = true
          } else {
            // Método D: verificar owner
            const ownerJid = meta.owner || meta.ownerPn || ''
            if (ownerJid === botJid || cleanNum(ownerJid) === botNum) {
              botIsAdmin = true
            }
          }
        }

        // Asegurar que el grupo esté en DB
        const dbDoc = dbGroupMap.get(jid)
        if (!dbDoc) {
          try {
            await Group.create({
              jid,
              name: meta.subject || '',
              active: botIsAdmin ? true : false
            })
          } catch (e) {
            // ignore duplicate
          }
        } else {
          // Actualizar nombre si cambió
          if (meta.subject && meta.subject !== dbDoc.name) {
            dbDoc.name = meta.subject
            await dbDoc.save()
          }
        }

        // Releer DB
        const finalDbDoc = await Group.findOne({ jid })
        const enDB = !!finalDbDoc
        const activeDB = finalDbDoc?.active ?? (botIsAdmin ? true : false)
        const estaActivo = botIsAdmin || activeDB

        gruposInfo.push({
          jid,
          meta,
          botIsAdmin,
          enDB,
          activo: estaActivo
        })
      }

      // Ordenar por miembros descendente
      gruposInfo.sort((a, b) =>
        (b.meta.participants?.length || b.meta.size || 0) -
        (a.meta.participants?.length || a.meta.size || 0)
      )

      // Construir mensaje
      const lineas = []
      lineas.push(`📊 *GRUPOS DONDE EL BOT ESTÁ AGREGADO*`)
      lineas.push(`Total: ${gruposInfo.length} grupo(s)\n`)

      for (let i = 0; i < gruposInfo.length; i++) {
        const { jid, meta, botIsAdmin, enDB, activo } = gruposInfo[i]
        const nombre = meta.subject || 'Sin nombre'
        const miembros = meta.participants?.length || meta.size || 0
        const botAdminStr = botIsAdmin ? 'Sí (admin)' : 'No (miembro)'
        const fechaCreacion = meta.creation
          ? new Date(meta.creation * 1000).toLocaleDateString('es-PE')
          : 'Desconocida'
        const enDBStr = enDB ? 'Sí' : 'No'
        const guardandoStr = botIsAdmin ? 'Sí' : 'No'
        const estadoStr = activo ? 'Activo' : 'Inactivo'

        lineas.push(`${i + 1}. *${nombre}*`)
        lineas.push(`   ID: ${jid}`)
        lineas.push(`   Miembros: ${miembros} | Bot es admin: ${botAdminStr}`)
        lineas.push(`   Estado: ${estadoStr} | En DB: ${enDBStr} | Guardando: ${guardandoStr}`)
        lineas.push(`   Creado: ${fechaCreacion}`)
        lineas.push('')
      }

      const textoCompleto = lineas.join('\n')
      const MAX_LENGTH = 4000

      if (textoCompleto.length <= MAX_LENGTH) {
        await sock.sendMessage(chatJid, { text: textoCompleto })
      } else {
        const partes = []
        let actual = ''
        for (const linea of lineas) {
          if ((actual + linea + '\n').length > MAX_LENGTH) {
            if (actual) partes.push(actual)
            actual = linea + '\n'
          } else {
            actual += linea + '\n'
          }
        }
        if (actual) partes.push(actual)

        const totalPartes = partes.length
        for (let i = 0; i < totalPartes; i++) {
          const encabezado = `📊 GRUPOS DONDE EL BOT ESTÁ AGREGADO\nTotal: ${gruposInfo.length} grupo(s) - Parte ${i + 1}/${totalPartes}\n\n`
          await sock.sendMessage(chatJid, { text: encabezado + partes[i] })
        }
      }

    } catch (error) {
      console.error('Error en grouplist:', error)
      await sock.sendMessage(chatJid, {
        text: `❌ Error al obtener la lista de grupos: ${error.message}`
      })
    }
  }
}
