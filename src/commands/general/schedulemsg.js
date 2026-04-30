// Comando para programar mensajes automáticos en grupos
// Permite enviar mensajes predefinidos con intervalos configurables
// Detecta fecha objetivo y calcula tiempo restante (horas, minutos, segundos)
// Formato tipo WhatsApp con menciones ocultas

import User from '../../database/User.js'

// Arreglo de mensajes predefinidos para Ultra Perú
// { text: string, placeholder: '{HORAS}' } - placeholder será reemplazado por tiempo restante al final como cita
const ULTRA_MESSAGES = [
  {
    id: 1,
    text: `¡Vamos a vivir la locura! 🎶🔥

🎟️ ¿Aún no tienes tu entrada? ¡Tengo disponibles a la venta! Escríbeme y asegura tu lugar.
🔄 Y si por algún motivo de fuerza mayor no puedes asistir, también compro entradas.
📩 Escribeme  https://wa.me/51944784488

> Faltan {HORAS}`
  },
  {
    id: 2,
    text: `⏳ ¡Se acaba el tiempo! 🇵🇪🎧

✅ Tengo entradas a la venta, listas para ti.
✅ ¿Hubo un cambio de planes y no puedes ir? Te compro tu entrada, háblame al interno.

¡Alisten esos outfits! ✨

> Faltan {HORAS}`
  },
  {
    id: 3,
    text: `¡Gente! ⚡ Vamos a Ultra Perú 🎶

👉 Por si acaso, tengo entradas a la venta.
👉 También compro entradas si te surgió un inconveniente y ya no podrás ir.

Cualquier cosita, me mandan un mensaje. ¡Let's rave! 👽🫶

> Faltan {HORAS}`
  },
  {
    id: 4,
    text: `¡Vamos a hacer vibrar el Ultra! 🔊💥

Si todavía estás buscando cómo ir, ¡escríbeme! 🎟️ Tengo entradas disponibles a la venta.
Y si al final se te complicó y te vas a perder el festival 😢, avísame porque también estoy comprando entradas.

¡Activos todos! 🚀

> Faltan {HORAS}`
  },
  {
    id: 5,
    text: `¿Te falta ticket? 🎫 VENDO ENTRADAS.
¿Te sobra un ticket o no puedes ir? 💵 COMPRO ENTRADAS.

Trato rápido y seguro. Mándame un mensaje y lo cerramos al toque. 🤝📲

> Faltan {HORAS}`
  },
  {
    id: 6,
    text: `Hola a todos 👋 ¡Ya no falta nada para el Ultra Perú! 🤩

Por si acaso, les recuerdo que tengo algunas entradas a la venta 🎟️✨.
Además, si alguien tuvo un cruce de horarios, una emergencia y ya no puede asistir, me avisa porque también estoy comprando. ¡Para que no pierdan su dinero! 💸

Un abrazo y vayan calentando motores. 🎶🔥

> Faltan {HORAS}`
  },
  {
    id: 7,
    text: `💣 Vamos a Ultra Perú. 🤯🔉

Asegura tu ingreso YA: 🎫 Tengo entradas a la venta.
Si la vida se puso en contra y no vas a poder ir 💔, no te estreses, también te compro tu entrada.

¡Escríbeme por DM y cuadramos! 📲⚡

> Faltan {HORAS}`
  },
  {
    id: 8,
    text: `Para los que siguen buscando o tuvieron cambios de planes, les dejo esta info: 🇵🇪🎶

🔹 VENDO ENTRADAS: Pregunta por disponibilidad al DM. 🎫
🔹 COMPRO ENTRADAS: Si no puedes ir, te la compro rápido y seguro. 🤝

¡No se queden con las ganas ni con las entradas en la mano! Escríbanme. 📲

> Faltan {HORAS}`
  },
  {
    id: 9,
    text: `⏳😱 ULTRA PERÚ ESTÁ AQUÍ NOMÁS 😱⏳ 🇵🇪🎵

🚨 🎟️ ¡Tengo entradas a la venta! ¡Asegura tu pase! 🎟️ 🚨
😢 🔄 ¿No puedes ir? ¡Tranqui, yo también COMPRO entradas! 🔄 😢

📲 ¡Manda mensaje y armamos el plan! 🚀💥

> Faltan {HORAS}`
  },
  {
    id: 10,
    text: `🔔 ÚLTIMO LLAMADO 🔔 ¡Vamos a Ultra Perú! 🎶🔥

🎟️ Tengo tickets a la venta. ¡Última oportunidad para estar ahí!
💵 Compro tickets. Si por x motivo no la haces, pásame la voz y arreglamos para comprártela.

¡Nos vemos bailando! 👽🖖

> Faltan {HORAS}`
  },
  {
    id: 11,
    text: `🎪 ¡El Ultra Perú ya está aquí! 🇵🇪🎶

A los que todavía no tienen cómo entrar:
→ Tengo entradas a la venta 🎟️
A los que ya no van a poder ir:
→ También te compro la entrada, sin dramas 🤝

Escríbeme por interno y coordinamos al toque. ¡Se viene algo épico! 💥

> Faltan {HORAS}`
  },
  {
    id: 12,
    text: `Buenas, gente 🙌

Solo pasando a recordarles que:

📌 Tengo entradas disponibles si aún necesitas la tuya.
📌 Compro entradas si cambiaron tus planes y ya no podrás asistir.

No lo dejes para el último minuto, mándame un mensaje. 😊🎵

> Faltan {HORAS}`
  },
  {
    id: 13,
    text: `Oigan 👀 ¿Ya confirmaron su asistencia al Ultra Perú? 🎶🔥

💬 Pregúntenme si buscan entradas — tengo disponibles.
💬 Y si la vida les jugó una mala pasada y no irán 😅, no se preocupen, les compro su entrada.

¡Todo rápido y sin complicaciones! Mensaje directo. 📲

> Faltan {HORAS}`
  },
  {
    id: 14,
    text: `🚨 ATENCIÓN RAVERS 🚨

¿Buscas entrada de último momento? 🎫 Tengo.
¿Te quedaste con entrada y ya no puedes ir? 💵 Te la compro.

No hay vuelta que darle. Escríbeme y en 5 minutos lo resolvemos. ⚡

> Faltan {HORAS}`
  },
  {
    id: 15,
    text: `Para todos los que están en modo "¿voy o no voy?" 😬🎶

Les digo: ¡VAYAN! Y si les falta el ticket, yo los ayudo:

✔️ Tengo entradas a la venta.
✔️ Si definitivamente no pueden, también les compro la suya.

Háblame por acá. ¡Vamos al Ultra Perú! 🇵🇪🔥

> Faltan {HORAS}`
  },
  {
    id: 16,
    text: `Gente, rápido: 🏃‍♂️💨

🎟️ VENDO entradas — por si las necesitas.
🎟️ COMPRO entradas — por si ya no puedes ir.

Sin rodeos, sin demoras. Un mensajito y listo. 📩
¡Nos vemos en el Ultra! 🎧🇵🇪

> Faltan {HORAS}`
  },
  {
    id: 17,
    text: `Hey, ¿cómo están? 🙋‍♀️

Les paso la voz porque sé que siempre hay alguien buscando o vendiendo a último momento:

🎫 Tengo entradas para el Ultra Perú si las necesitas.
🎫 ¿Ya no vas? Cuéntame, te compro tu entrada con mucho gusto.

Mensaje privado y arreglamos. 💪🎶

> Faltan {HORAS}`
  },
  {
    id: 18,
    text: `🔑 La clave para estar en el Ultra Perú: ¡una entrada! 🎟️😄

Y si te falta esa clave, aquí estoy yo:
→ Vendo entradas. Precio justo, trato serio.
→ Compro entradas. Rápido y sin vueltas.

Escríbeme cuando quieras. ¡El festival nos espera! 🎶🔥

> Faltan {HORAS}`
  },
  {
    id: 19,
    text: `🎤 ¡Últimos días para el Ultra Perú! 🇵🇪💥

Si eres de los que dejó todo para el final (sin juzgar 😅), ¡te entiendo!
Por eso:

• VENDO entradas → escríbeme
• COMPRO entradas → si ya no puedes ir, no las desperdicies

Todo legal y rápido. Mensaje al interno. 📲

> Faltan {HORAS}`
  },
  {
    id: 20,
    text: `¿Ya saben qué harán este fin de semana? 🤔

Yo sí sé: ¡Ultra Perú! 🎧🇵🇪

Para los que aún están coordinando:
▶️ Tengo entradas a la venta — avísame.
▶️ ¿No podrás ir? También te compro la entrada — avísame igual.

¡Que no quede ninguna excusa! 💪

> Faltan {HORAS}`
  },
  {
    id: 21,
    text: `Aloooo 📣🎶

Solo recordarles que estoy con entradas del Ultra Perú disponibles para quien las necesite 🎫.
Y también por si alguno tuvo un imprevisto y ya no va — les compro sin drama. 🤝

Manden privado o escriban al WhatsApp, ¡respondemos rápido! 📲

> Faltan {HORAS}`
  },
  {
    id: 22,
    text: `Amigos, ¡qué emoción! 🥹🎶

El Ultra Perú ya está a la vuelta de la esquina y quiero asegurarme de que nadie se quede fuera.

🎟️ Si buscas entradas, tengo disponibles.
💸 Si no puedes ir, te compro la tuya para que no pierdas tu inversión.

Cualquier duda, aquí estoy. 😊

> Faltan {HORAS}`
  },
  {
    id: 23,
    text: `¡Señores y señoras, el conteo regresivo empezó! ⏱️🇵🇪

🔥 ¿Aún sin entrada? Tengo a la venta, escríbeme.
🔥 ¿Ya no irás? No te quedes con ella, te la compro.

Es sencillo, seguro y al toque. ¡Vamos que vamos! 🚀🎧

> Faltan {HORAS}`
  },
  {
    id: 24,
    text: `Waaa, ¡qué cerca está el Ultra Perú! 😍🎶

Rápido antes de que se me olvide decirles:

🎫 Vendo entradas. Pídeme info por MD.
🎫 Compro entradas. Si no vas, no las desperdicies.

¡Todos al baile! 💃🕺🔉

> Faltan {HORAS}`
  },
  {
    id: 25,
    text: `Hola a todos 👋
Breve recordatorio festival-lover:

📍 Si no tienes entrada todavía → Tengo.
📍 Si tienes entrada y ya no irás → Te la compro.

Simple. Claro. Directo. Mensaje al privado. 🎯🎶

> Faltan {HORAS}`
  },
  {
    id: 26,
    text: `🎡 La magia del Ultra Perú está cerca 🎡

Y para que todos puedan vivir esa magia:

✨ VENDO entradas — precio justo y trato confiable.
✨ COMPRO entradas — si ya no puedes asistir, háblame.

¡No te quedes con las ganas! Mensaje y coordinamos. 💌🎧

> Faltan {HORAS}`
  },
  {
    id: 27,
    text: `Oye tú que estás scrolleando sin destino 😄📱

¡Para! Esto te interesa:

→ 🎟️ Tengo entradas para el Ultra Perú a la venta.
→ 💵 ¿No puedes ir? Te compro tu entrada al toque.

Mandame un mensaje. ¡El buen rato está garantizado! 🎶🇵🇪

> Faltan {HORAS}`
  },
  {
    id: 28,
    text: `Paisanos 🤜🤛

Se acerca la noche del Ultra Perú 🌙🎧 y quiero que todos estén dentro.

🟢 Tengo entradas disponibles a la venta.
🔴 ¿No vas? No pierdas tu plata, te compro tu entrada.

Escríbeme y lo vemos. ¡Sin dramas! 😌🎶

> Faltan {HORAS}`
  },
  {
    id: 29,
    text: `Recordatorio exprés ☕📲

✅ Vendo entradas para el Ultra Perú.
✅ Compro entradas de quien no pueda ir.

Rápido, seguro y de buena fe. Escríbeme cuando gustes 🤝🎫

> Faltan {HORAS}`
  },
  {
    id: 30,
    text: `¡Buenas vibras para todos! ✌️🌈

Hoy solo vengo a dejarles esto:
🎟️ Tengo entradas para el Ultra Perú.
💸 Si ya no vas, también te compro la tuya.

No busques más, escríbeme y en un rato lo resolvemos. ¡Hasta el festival! 🎶🔥

> Faltan {HORAS}`
  },
  {
    id: 31,
    text: `¡Ey! 👋 Rápidito:

¿Aún buscas entrada para el Ultra? 🎫 → Tengo.
¿Ya tienes una pero no puedes ir? 💵 → Te la compro.

Sin rodeos. Mensaje directo y lo cuadramos. 📲🇵🇪

> Faltan {HORAS}`
  },
  {
    id: 32,
    text: `Querida comunidad raver 🎧💜

Por si aún hay dudas: aquí estoy para ayudar.

🔹 VENDO entradas al Ultra Perú — disponibilidad limitada, pregunta ya.
🔹 COMPRO entradas — si los planes cambiaron, yo les tomo la suya.

Háblame por acá o por WhatsApp. 🤍

> Faltan {HORAS}`
  },
  {
    id: 33,
    text: `¡Atentos, que esto es importante! 📢🎶

Se vienen las horas previas al Ultra Perú 🇵🇪 y quiero asegurarme que:

→ Quien busca entrada, la encuentre. 🎫 Tengo.
→ Quien no puede ir, no pierda su plata. 💵 Te la compro.

Condiciones claras, trato justo. Escríbanme. 🙌

> Faltan {HORAS}`
  },
  {
    id: 34,
    text: `Amiguis 🫂

¡El Ultra Perú ya huele a inminente! 🔥🎧

Así que si necesitas:
🎟️ Comprar entrada → Aquí tengo, pregúntame.
💸 Vender tu entrada → También te compro, sin problemas.

DM abierto para lo que necesiten. ¡Vamos a vivir la música! 🎶

> Faltan {HORAS}`
  },
  {
    id: 35,
    text: `¿Listo para el Ultra Perú? 🙋‍♂️🎵

Si la respuesta es "me falta el ticket" 😬 → Tengo entradas a la venta.
Si la respuesta es "ya no voy" 😢 → No pierdas tu inversión, te compro la entrada.

¡Mándame un mensaje y resolvemos HOY! 📲

> Faltan {HORAS}`
  },
  {
    id: 36,
    text: `Solo dos cosas, rápido 🗣️:

1️⃣ Tengo entradas para el Ultra Perú si las necesitas.
2️⃣ Compro entradas si ya no puedes asistir.

Directo al DM. ¡Nos vemos en la pista! 🕺🇵🇪🎶

> Faltan {HORAS}`
  },
  {
    id: 37,
    text: `¡Uyyyy! 😱🎶 ¿Ya vieron cuánto falta para el Ultra Perú?

Apúrense los que aún buscan su ticket:
🎫 Tengo entradas disponibles, escriban sin miedo.
💰 ¿Se les cruzó algo y no van? Tranquis, les compro.

¡Todos merecen vivir el Ultra! 🔥🇵🇪

> Faltan {HORAS}`
  },
  {
    id: 38,
    text: `Última pasada antes del evento 🎠🎶

Si alguien necesita:

● Comprar entrada → Tengo, escríbeme. ✅
● Vender entrada → Te la compro sin vueltas. ✅

Todo rápido y con confianza. ¡Que viva la música! 🎧💥

> Faltan {HORAS}`
  },
  {
    id: 39,
    text: `Gente, ¡el momento llegó! 🥳🎉

Les cuento rapidito:
🎟️ Vendo entradas para el Ultra Perú — pídeme info al MD.
🎟️ Compro entradas — si ya no es posible que vayas, yo las tomo.

¡Nadie se queda sin bailar! 💃🇵🇪

> Faltan {HORAS}`
  },
  {
    id: 40,
    text: `Atenti, atenti 📣🎶

Antes de que se me llene la agenda:
→ Tengo entradas para Ultra Perú si te hace falta una. 🎫
→ También compro si por algún motivo dejaste de ir. 💵

Mensaje privado y coordinamos. ¡Simple! 😎

> Faltan {HORAS}`
  },
  {
    id: 41,
    text: `Hola amigos 🌟

Ya casi ya para el Ultra Perú 🇵🇪🎧 y quiero que todos estén en la fiesta.

🔸 ¿Te falta entrada? Tengo disponibles.
🔸 ¿No puedes ir? No le des la vuelta, te compro la tuya.

Escríbeme sin pensarlo dos veces. ¡Nos vemos ahí! 🔥

> Faltan {HORAS}`
  },
  {
    id: 42,
    text: `¡Buenos días/tardes/noches, como sea que estén leyendo esto! 😄🎶

Breve anuncio:

📌 VENDO entradas Ultra Perú — escríbeme para precios y detalles.
📌 COMPRO entradas Ultra Perú — si ya no irás, pásame la voz.

¡Todo bajo control! 🤙💜

> Faltan {HORAS}`
  },
  {
    id: 43,
    text: `¡Que no cunda el pánico! 🚨😂

Si aún no tienes tu entrada para el Ultra Perú:
→ Tengo disponibles 🎫 — solo escríbeme.

Y si ya tienes pero la vida dijo "no":
→ Te la compro 💸 — también solo escríbeme.

¡Todo tiene solución! 🙌🎶

> Faltan {HORAS}`
  },
  {
    id: 44,
    text: `Buena vibra para todos 🌊🎶

Estoy con entradas disponibles para el Ultra Perú 🎫 por si alguien las necesita. Y si cambiaron los planes y tienes una de más, yo te la tomo. 🤝

Háblame al privado, respondemos rápido. ¡Vamos a bailar! 💃🕺

> Faltan {HORAS}`
  },
  {
    id: 45,
    text: `Oyeee 👀🎵

¿Tienes todo listo para el Ultra Perú? 🇵🇪

Si te falta lo más importante — el ticket:
✅ Tengo entradas a la venta.

Y si lo que sobra es el ticket porque ya no irás:
✅ También te lo compro.

No lo pienses más, mándame un mensaje. 📲🔥

> Faltan {HORAS}`
  },
  {
    id: 46,
    text: `Aviso para navegantes 🚢🎶

Antes de que arranque el Ultra Perú 🇵🇪🎧, les cuento:

🟠 Vendo entradas — disponibles ahora mismo.
🟠 Compro entradas — si ya no puedes ir.

Trato serio, rapidito. Escríbanme. 📩🤝

> Faltan {HORAS}`
  },
  {
    id: 47,
    text: `¡Eh, tú! 😄👇

Sí, tú que todavía no consiguió entrada para el Ultra Perú.

🎟️ Tengo disponibles. Precio justo. Escríbeme.

Y si alguien tiene entrada de sobra porque ya no irá:
💵 También te la compro. Sin demora.

¡Esto no puede esperar! 🚀🎶

> Faltan {HORAS}`
  },
  {
    id: 48,
    text: `Amigos, último aviso de mi parte 📢🙌

Si alguno de sus conocidos busca o vende entrada para el Ultra Perú, pásenle esta info:

🎫 Vendo entradas — disponibles.
💸 Compro entradas — sin complicaciones.

Mensaje al privado y coordinamos. ¡Gracias a todos! 💜🎶

> Faltan {HORAS}`
  },
  {
    id: 49,
    text: `No me canso de decirlo 😅🎧:

¡El Ultra Perú va a estar BRUTAL! 🔥🇵🇪

Y para que nadie se lo pierda:
→ 🎟️ Tengo entradas a la venta.
→ 💵 Compro entradas a quien ya no pueda asistir.

Rápido, seguro y sin dramas. Escríbeme. 📲

> Faltan {HORAS}`
  },
  {
    id: 50,
    text: `¡Última llamada! ✈️🎶

Se cierra el telón para conseguir entradas del Ultra Perú 🎟️🇵🇪.

🚀 Aún vendo entradas — ¡ahora o nunca!
🤝 Aún compro entradas — si definitivamente ya no irás.

No lo dejes para mañana, mañana ya será el Ultra. 😉
¡Nos vemos en la pista! 🎧🔥

> Faltan {HORAS}`
  }
]

// Configuración global de la fecha objetivo (2 de mayo a las 01:00)
const TARGET_DATE = new Date(new Date().getFullYear(), 4, 2, 1, 0) // Mes 4 = mayo (0-index), 01:00

// Mapa de tareas activas por grupo
const activeTasks = new Map()

export default {
  name: 'schedulemsg',
  aliases: ['programar', 'automsg', 'auto', 'scheduler'],
  category: 'general',
  adminOnly: true,
  groupOnly: true,
  description: 'Programa mensajes automaticos con menciones (calcula tiempo exacto restante). Uso: .schedulemsg start [intervalo] | stop | status | list | send <indice> | config <fecha>',

  execute: async (sock, m, args, context) => {
    const { chatJid, isGroup, groupMetadata } = context

    if (!isGroup) {
      return sock.sendMessage(chatJid, {
        text: '⛔ Este comando solo funciona en grupos.'
      })
    }

    const groupId = chatJid
    const subCommand = args[0]?.toLowerCase() || 'status'

    if (subCommand === 'start' || subCommand === 'iniciar') {
      return await startSchedule(sock, m, args, context)
    } else if (subCommand === 'stop' || subCommand === 'detener') {
      return await stopSchedule(sock, m, context)
    } else if (subCommand === 'status' || subCommand === 'estado') {
      return await showStatus(sock, m, context)
    } else if (subCommand === 'list' || subCommand === 'listar') {
      return await listMessages(sock, m, context)
    } else if (subCommand === 'config' || subCommand === 'configurar') {
      return await configTargetDate(sock, m, args, context)
    } else if (subCommand === 'send' || subCommand === 'enviar') {
      return await sendImmediateMessage(sock, m, args, context)
    } else {
      return sock.sendMessage(chatJid, {
        text: getUsage()
      })
    }
  }
}

async function startSchedule(sock, m, args, context) {
  const { chatJid, groupMetadata, isBotAdmin } = context
  const senderJid = m.key.participant || m.key.remoteJid
  const intervalMin = parseInt(args[1]) || 30

  if (!isBotAdmin) {
    return sock.sendMessage(chatJid, {
      text: '⛔ El bot debe ser administrador para enviar menciones.'
    })
  }

  if (intervalMin < 5 || intervalMin > 1440) {
    return sock.sendMessage(chatJid, {
      text: '⛔ El intervalo debe estar entre 5 y 1440 minutos.'
    })
  }

  const groupId = chatJid

  // Detener tarea existente si hay
  if (activeTasks.has(groupId)) {
    clearInterval(activeTasks.get(groupId).timer)
  }

  // Crear nueva tarea
  const task = {
    timer: null,
    interval: intervalMin,
    msgIndex: 0,
    startedAt: new Date(),
    sentCount: 0
  }

   // Función de envío - ciclo por todos los mensajes
  const sendFunc = async () => {
    try {
      await sendGroupMessage(sock, groupId, task.msgIndex, groupMetadata)
      task.sentCount++
      // Ciclo al siguiente mensaje
      task.msgIndex = (task.msgIndex + 1) % ULTRA_MESSAGES.length
    } catch (e) {
      console.error(`Error enviando mensaje programado en ${groupId}:`, e)
    }
  }

  // Enviar primero y luego programar
  await sendFunc()
  task.timer = setInterval(sendFunc, intervalMin * 60 * 1000)
  activeTasks.set(groupId, task)

  const hoursRemaining = calculateHoursRemaining()
  const nextMsg = formatMessage(ULTRA_MESSAGES[0].text, hoursRemaining)

  await sock.sendMessage(senderJid, {
    text: `🚀 ¡Tarea programada iniciada!

📨 Grupo: ${groupMetadata?.subject || groupId}
📅 Comenzando desde: Mensaje #1
⏱ Intervalo: ${intervalMin} min
⌛ Objetivo: 2 de Mayo (${hoursRemaining} restantes)
🔄 Próximo envío: ${intervalMin} min

📄 Vista previa:
${nextMessagePreview(nextMsg)}`
  })
}

async function stopSchedule(sock, m, context) {
  const { chatJid } = context
  const groupId = chatJid

  if (!activeTasks.has(groupId)) {
    return sock.sendMessage(chatJid, {
      text: 'ℹ️ No hay ninguna tarea activa en este grupo.'
    })
  }

  const task = activeTasks.get(groupId)
  clearInterval(task.timer)
  activeTasks.delete(groupId)

  await sock.sendMessage(chatJid, {
    text: `🛑 Tarea detenida.
📊 Mensajes enviados: ${task.sentCount}
⏱ Duración: ${Math.round((new Date() - task.startedAt) / 60000)} min`
  })
}

async function showStatus(sock, m, context) {
  const { chatJid, groupMetadata } = context
  const groupId = chatJid

  const hoursRemaining = calculateHoursRemaining()

  if (!activeTasks.has(groupId)) {
    return sock.sendMessage(chatJid, {
      text: `📊 Estado - ${groupMetadata?.subject || 'Grupo'}

⏱ Sin tareas activas
🎯 Fecha objetivo: 2 de Mayo a las 01:00 (${hoursRemaining} restantes)
📃 Mensajes disponibles: ${ULTRA_MESSAGES.length}

Para iniciar: .schedulemsg start <intervalo_min>`
    })
  }

  const task = activeTasks.get(groupId)
  const elapsed = Math.round((new Date() - task.startedAt) / 1000)
  const preview = formatMessage(ULTRA_MESSAGES[task.msgIndex].text, hoursRemaining)

  await sock.sendMessage(chatJid, {
    text: `📊 Estado - Tarea Activa

📨 Grupo: ${groupMetadata?.subject || groupId}
📍 Próximo mensaje: #${task.msgIndex + 1}
⏱ Intervalo: ${task.interval} min
⏱ En ejecución desde: ${formatDuration(elapsed)}
📊 Mensajes enviados: ${task.sentCount}
⌛ Faltan al 2 de Mayo: ${hoursRemaining}

📄 Vista previa próximo mensaje:
${nextMessagePreview(preview)}`
  })
}

async function listMessages(sock, m, context) {
  const { chatJid } = context

  let list = `📄 Mensajes Disponibles (${ULTRA_MESSAGES.length}):

`
  ULTRA_MESSAGES.forEach((msg, idx) => {
    const lines = msg.text.split('\n')
    list += `${idx + 1}. ${lines[0].substring(0, 60)}${lines[0].length > 60 ? '...' : ''}\n`
  })

  list += `\nUso: .schedulemsg start <intervalo>
Ej: .schedulemsg start 30`

  await sock.sendMessage(chatJid, { text: list })
}

async function configTargetDate(sock, m, args, context) {
  const { chatJid } = context
  const dateStr = args[1]

  if (!dateStr) {
    return sock.sendMessage(chatJid, {
      text: `📅 Configuración de fecha objetivo

Actual: 2 de Mayo a las 01:00
Uso: .schedulemsg config yyyy-mm-dd
Ej: .schedulemsg config ${new Date().getFullYear()}-05-02`
    })
  }

  // Modo global temporal
  await sock.sendMessage(chatJid, {
    text: `⚠️ Nota: La fecha objetivo está fijada al 2 de Mayo en este bot.
Para uso personalizado, modifica TARGET_DATE en el código.`
  })
}

async function sendImmediateMessage(sock, m, args, context) {
  const { chatJid, groupMetadata, isBotAdmin } = context
  const msgIndex = parseInt(args[1]) || 0

  if (!isBotAdmin) {
    return sock.sendMessage(chatJid, {
      text: '⛔ El bot debe ser administrador.'
    })
  }

  if (msgIndex < 0 || msgIndex >= ULTRA_MESSAGES.length) {
    return sock.sendMessage(chatJid, {
      text: `⛔ Índice inválido (0-${ULTRA_MESSAGES.length - 1}).`
    })
  }

  await sendGroupMessage(sock, chatJid, msgIndex, groupMetadata)

  await sock.sendMessage(chatJid, {
    text: `✅ Mensaje #${msgIndex + 1} enviado`
  })
}

async function sendGroupMessage(sock, groupId, msgIndex, groupMetadata) {
  const allParticipants = getAllParticipants(groupMetadata)
  const hoursRemaining = calculateHoursRemaining()
  const messageText = formatMessage(ULTRA_MESSAGES[msgIndex].text, hoursRemaining)

  // Enviar con menciones (ocultas en WhatsApp)
  await sock.sendMessage(groupId, {
    text: messageText,
    mentions: allParticipants
  })
}

function calculateHoursRemaining() {
  const now = new Date()
  const diffMs = Math.max(0, TARGET_DATE - now)

  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000)

  return `${hours}h : ${minutes}m : ${seconds}s`
}

function formatMessage(text, hours) {
  return text.replace(/{HORAS}/g, hours.toString())
}

function nextMessagePreview(text) {
  const lines = text.split('\n')
  return '```' + lines.slice(0, 8).join('\n') + '\n...\n```'
}

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  let result = ''
  if (h > 0) result += `${h}h `
  if (m > 0) result += `${m}m `
  result += `${s}s`
  return result
}

function getAllParticipants(groupMetadata) {
  return (groupMetadata?.participants || [])
    .map(p => p.id)
    .filter(Boolean)
}

function getUsage() {
  return `🎛 Comando: schedulemsg (Programación de mensajes)

📝 Sintaxis:
  .schedulemsg start <intervalo_min>  - Inicia programación (ciclo todos los mensajes)
  .schedulemsg stop                   - Detiene programación
  .schedulemsg status                 - Muestra estado
  .schedulemsg list                   - Lista mensajes
  .schedulemsg send <indice>          - Envía mensaje ahora

📌 Ejemplos:
  .schedulemsg start 30    (cada 30 min, ciclo mensajes 1-10)
  .schedulemsg start 5     (cada 5 min, ciclo mensajes 1-10)
  .schedulemsg stop
  .schedulemsg status

💡 Los mensajes muestran el tiempo restante al final como cita
   (> Faltan Xh : Ym : Zs) hasta el 2 de Mayo a las 01:00.`
}
