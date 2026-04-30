// src/handlers/messageHandler.js
// Procesamiento central de cada mensaje entrante.
// Lógica de activación: el bot (fromMe) siempre puede comandos.
// Otros usuarios: solo en grupos donde el bot es admin (o group active=true).
// Guardado en DB: solo DM + grupos donde bot es admin.

import User from '../database/User.js'
import Group from '../database/Group.js'
import { extractText, getSenderJid, getSenderJidAlt } from '../utils/messageUtils.js'
import { logMessage } from '../utils/logger.js'
import { BOT_NUMBER, PREFIX } from '../config/env.js'

export async function messageHandler(sock, m, commands) {
  if (!m.message) return

  const chatJid = m.key.remoteJid
  if (!chatJid) return

  const isGroup = chatJid.endsWith('@g.us')
  const fromMe = m.key.fromMe

  const senderJid = getSenderJid(m)
  if (!senderJid) return

  const senderJidAlt = getSenderJidAlt(m)

  // JID del bot
  const botJid = sock.user?.id || `${BOT_NUMBER}@s.whatsapp.net`
  // Extraer solo dígitos del número del bot para comparación flexible
  const cleanNum = (str) => (str || '').replace(/\D/g, '')
  const botNum = cleanNum(BOT_NUMBER)
  // Extraer número del bot desde su JID
  const botJidNum = cleanNum(botJid)

  // Extraer texto
  const textBody = extractText(m)
  const isCommand = textBody.startsWith(PREFIX)

  // Logger
  logMessage(m, isCommand)

  // Variables de contexto
  let groupMetadata = null
  let isGroupAdmin = false
  let isBotAdmin = false
  let groupDoc = null

  // Si es grupo: obtener metadata, verificar admin y obtener/crear documento
  if (isGroup) {
    try {
      groupMetadata = await sock.groupMetadata(chatJid)

      // Determinar si el bot es admin
      let foundAsAdmin = false

       // Método 1: groupGetAdmins (lista oficial de admins)
       if (typeof sock.groupGetAdmins === 'function') {
         try {
           const adminJids = await sock.groupGetAdmins(chatJid)
           foundAsAdmin = adminJids.some(adminJid =>
             adminJid === botJid || cleanNum(adminJid) === botNum || cleanNum(adminJid) === botJidNum
           )
         } catch (e) {
           // ignore
         }
       }

       // Método 2: groupGetParticipants (lista completa)
       if (!foundAsAdmin && typeof sock.groupGetParticipants === 'function') {
         try {
           const participants = await sock.groupGetParticipants(chatJid)
           const botP = participants.find(p => {
             const pid = p.id || p.phoneNumber || ''
             return pid === botJid || 
                    cleanNum(pid) === botNum || 
                    cleanNum(pid) === botJidNum ||
                    (p.phoneNumber && cleanNum(p.phoneNumber) === botNum)
           })
           if (botP && (botP.admin === 'admin' || botP.admin === 'superadmin' || botP.admin === true)) {
             foundAsAdmin = true
           }
         } catch (e) {
           // ignore
         }
       }

       // Método 3: participants de groupMetadata
       if (!foundAsAdmin) {
         const participants = groupMetadata.participants || []
         const botP = participants.find(p => {
           const pid = p.id || ''
           const pNum = p.phoneNumber || ''
           return pid === botJid || 
                  cleanNum(pid) === botNum || 
                  cleanNum(pid) === botJidNum ||
                  (pNum && cleanNum(pNum) === botNum) ||
                  (p.jid && cleanNum(p.jid) === botJidNum)
         })
         if (botP && (botP.admin === 'admin' || botP.admin === 'superadmin' || botP.admin === true)) {
           foundAsAdmin = true
         } else {
           // Método 4: verificar owner
           const ownerJid = groupMetadata.owner || groupMetadata.ownerPn || groupMetadata.ownerJid || ''
           if (ownerJid === botJid || 
               cleanNum(ownerJid) === botNum || 
               cleanNum(ownerJid) === botJidNum ||
               (groupMetadata.ownerPn && cleanNum(groupMetadata.ownerPn) === botNum)) {
             foundAsAdmin = true
           }
         }
       }

      isBotAdmin = foundAsAdmin

       // isGroupAdmin: si el remitente es admin del grupo
       const adminList = (groupMetadata.participants || [])
         .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
       isGroupAdmin = adminList.some(p => {
         const pid = p.id || ''
         const pPn = p.phoneNumber || ''
         const pJid = p.jid || ''
         return pid === senderJid || 
                cleanNum(pid) === cleanNum(senderJid) ||
                (pPn && cleanNum(pPn) === cleanNum(senderJid)) ||
                (pJid && cleanNum(pJid) === cleanNum(senderJid))
       })

    } catch (e) {
      console.error(`groupMetadata error en ${chatJid}:`, e.message)
      isBotAdmin = false
      isGroupAdmin = false
    }

    // Consultar/crear documento del grupo en DB
    try {
      groupDoc = await Group.findOne({ jid: chatJid })

      if (!groupDoc) {
        // Grupo nuevo: active = true si el bot es admin, false si no lo es
        const initialActive = isBotAdmin ? true : false
        groupDoc = await Group.create({
          jid: chatJid,
          name: groupMetadata?.subject || '',
          active: initialActive
        })
      } else {
        // Actualizar nombre si cambió
        if (groupMetadata && groupMetadata.subject && groupMetadata.subject !== groupDoc.name) {
          groupDoc.name = groupMetadata.subject
          await groupDoc.save()
        }
      }
    } catch (e) {
      console.error(`Group DB error en ${chatJid}:`, e.message)
    }
  }

  // ── Determinar si se debe procesar el mensaje (activación) ─────────────────
  // DM: siempre se procesa
  // Grupo:
  //   - fromMe (bot) → siempre se procesa
  //   - bot es admin → siempre se procesa
  //   - bot no es admin → solo si groupDoc.active === true
  let shouldProcess = true
  if (isGroup && !fromMe) {
    if (isBotAdmin) {
      shouldProcess = true
    } else if (groupDoc) {
      shouldProcess = groupDoc.active === true
    } else {
      // No hay documento: crear con active=false y no procesar
      try {
        await Group.create({
          jid: chatJid,
          name: groupMetadata?.subject || '',
          active: false
        })
      } catch (e) {
        // ignore duplicate
      }
      shouldProcess = false
    }
  }

  if (!shouldProcess) {
    return
  }

  // ── Guardar en DB (User) ───────────────────────────────────────────────────
  // Regla: solo mensajes de usuarios (fromMe=false)
  //   DM: SIEMPRE
  //   Grupos: solo si el bot es admin
  const debeGuardarEnDB = !fromMe && (!isGroup || (isGroup && isBotAdmin))

  if (debeGuardarEnDB) {
    User.findOneAndUpdate(
      { jid: senderJid },
      {
        $inc: { msgCount: 1 },
        $set: {
          pushName: m.pushName || '',
          ...(senderJidAlt ? { jidAlt: senderJidAlt } : {})
        }
      },
      { upsert: true, new: false }
    ).catch(err => console.error('DB upsert error:', err.message))
  }

  // Verificar prefijo de comando
  if (!textBody.startsWith(PREFIX)) return

  const [rawCmd, ...args] = textBody.slice(PREFIX.length).trim().split(/\s+/)
  if (!rawCmd) return

  const cmdName = rawCmd.toLowerCase()
  const command = commands.get(cmdName)
  if (!command) return

  // Pre-calcular groupMetadata si no se obtuvo antes
  if (isGroup && !groupMetadata) {
    try {
      groupMetadata = await sock.groupMetadata(chatJid)
    } catch (e) {
      console.error(`groupMetadata error en ${chatJid}:`, e.message)
    }
  }

  // Permisos de comando
  if (command.groupOnly && !isGroup) {
    return sock.sendMessage(chatJid, { text: '⛔ Este comando solo funciona en grupos.' })
  }

  if (command.adminOnly && !isGroupAdmin) {
    return sock.sendMessage(chatJid, {
      text: '⛔ Solo los administradores del grupo pueden usar este comando.',
      mentions: [senderJid]
    })
  }

  const dbUser = await User.findOne({ jid: senderJid })
  if (dbUser?.isBanned) {
    return sock.sendMessage(chatJid, { text: '🚫 Estás bloqueado del bot.' })
  }

   // isBotOwner: quien escaneó el QR (dueño técnico)
   const isBotOwner = senderJid === botJid || 
                      cleanNum(senderJid) === botNum || 
                      cleanNum(senderJid) === botJidNum

  const context = {
    chatJid,
    senderJid,
    senderJidAlt,
    isGroup,
    fromMe,
    isGroupAdmin,
    isBotAdmin,
    isBotOwner,
    groupMetadata,
    dbUser,
    textBody,
    args
  }

  try {
    await command.execute(sock, m, args, context)
  } catch (error) {
    console.error(`Error en comando "${command.name}":`, error)
    await sock.sendMessage(chatJid, {
      text: `❌ Error al ejecutar ${PREFIX}${command.name}: ${error.message}`
    })
  }
}
