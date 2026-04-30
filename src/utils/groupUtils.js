// src/utils/groupUtils.js
// Helpers para operaciones sobre grupos en Baileys v7.x

export function getAdminList(groupMetadata) {
  return groupMetadata.participants
    .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
    .map(p => p.id)
}

export function getRegularMemberList(groupMetadata) {
  return groupMetadata.participants
    .filter(p => p.admin !== 'admin' && p.admin !== 'superadmin')
    .map(p => p.id)
}

export function getAllParticipants(groupMetadata) {
  return groupMetadata.participants.map(p => p.id)
}

export function isAdmin(jid, groupMetadata) {
  return groupMetadata.participants.some(
    p => (p.id === jid || p.phoneNumber === jid) &&
         (p.admin === 'admin' || p.admin === 'superadmin')
  )
}