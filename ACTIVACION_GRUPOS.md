# Activación y Desactivación de Grupos

## Visión general

El bot puede encenderse o apagarse de forma selectiva en cada grupo donde esté agregado. Esto permite al dueño controlar en qué grupos el bot debe responder comandos.

## Comandos de gestión (solo DM del bot)

Estos comandos **solo pueden ejecutarse desde el chat privado del bot** (tu número contigo mismo). Ningún comando en grupo puede cambiar el estado de activación.

### `.grouplist`

Muestra todos los grupos donde el bot está agregado, con detalles completos:

```
📊 GRUPOS DONDE EL BOT ESTÁ AGREGADO
Total: 3 grupo(s)

1. *Mi Comunidad*
   🔑 ID: 120363012345678901@g.us
   👥 Miembros: 47
   🤖 Bot admin: ✅ Sí
   📝 Descripción: Charlas técnicas
   📅 Creado: 15/03/2026

2. *Amigos*
   🔑 ID: 120363098765432109@g.us
   👥 Miembros: 12
   🤖 Bot admin: ❌ No
   ...
```

**Uso:** Solo en DM del bot. No funciona en grupos.

### `.boton <id>`

Activa el bot en un grupo específico.

**Formato:**
```
.boton 120363012345678901@g.us
```

**Respuesta:**
```
✅ Bot ACTIVADO en el grupo:
📌 Nombre: Mi Comunidad
🔑 ID: 120363012345678901@g.us
📊 Estado: Encendido
```

Alternativa: responde a un mensaje del grupo con `.boton` (extrae el ID automáticamente).

### `.botoff <id>`

Desactiva el bot en un grupo.

```
.botoff 120363012345678901@g.us
```

**Respuesta:**
```
✅ Bot DESACTIVADO en el grupo:
📌 Nombre: Mi Comunidad
🔑 ID: 120363012345678901@g.us
📊 Estado: Apagado

❌ El bot ya no responderá a comandos en este grupo.
```

## Cómo funciona internamente

1. **Primera vez en un grupo:** Cuando el bot recibe un mensaje de un grupo nuevo, crea automáticamente un documento en la colección `groups` con `active: true` (por defecto). El bot está activo desde el primer mensaje.

2. **Desactivación:** Al ejecutar `.botoff`, se actualiza `active: false` en ese documento.

3. **Verificación:** En `messageHandler`, antes de procesar cualquier comando en un grupo:
   - Se consulta el documento `Group` por `jid`.
   - Si `active === false`, el handler retorna inmediatamente (el bot no responde, pero sí loguea).
   - Si `active === true` (o no hay documento), continúa.

4. **Activación:** `.boton` cambia `active` a `true`. El bot vuelve a responder en ese grupo.

5. **Persistencia:** El estado se guarda en MongoDB. Si el bot se reinicia, recuerda qué grupos están activos.

## Comportamiento según estado

| Estado del bot en el grupo | Respuesta a comandos | Guardado en DB (User) | Log en consola |
|---|---|---|---|
| **Activo** y **bot es admin** | Sí (todos) | Sí (msgCount incrementa) | Sí |
| **Activo** pero **bot NO es admin** | Solo comandos que no requieran ser admin del bot (ej: `.ping`, `.perfil`) | No (por regla) | Sí |
| **Desactivado** (`.botoff`) | No responde a ningún comando | No | Sí (solo log del mensaje entrante) |

## Ejemplo completo

1. Bot en grupo `X` con `active: true` y bot admin → `.ping` responde, se guardamsgCount.
2. Dueño envía `.botoff X` → `active: false`.
3. Usuario envía `.ping` en grupo X → Bot no responde, en consola solo aparece el log del mensaje entrante.
4. Dueño envía `.boton X` → `active: true`.
5. Usuario `.ping` → Bot responde de nuevo.

## Obtención de IDs de grupo

- Usa `.grouplist` para ver todos los IDs.
- O responde a un mensaje del grupo en el DM del bot con `.boton` (sin args) — el bot extrae el `chatJid` del mensaje citado automáticamente.

## Consideraciones

- El bot **no puede desactivarse a sí mismo** en el grupo donde se ejecuta `.botoff` (requiere DM).
- Cambios manuales en la colección `groups` de MongoDB también afectan el comportamiento.
- Si el bot no es admin en un grupo, igual puede estar `active: true`, pero solo comandos que no requieran permisos de admin funcionarán (ej: `.ping`, `.ranking`).
- Los comandos admin-only del usuario (`.warn`, `.kick`) siguen requiriendo que el **usuario** sea admin del grupo, independientemente del estado del bot.

## Troubleshooting

**.boton no responde:** Asegúrate de ejecutarlo desde DM del bot, no desde un grupo.

**El bot sigue respondiendo después de .botoff:** Verifica en MongoDB Atlas que el campo `active` sea `false` para ese `jid`.

**.botoff en un grupo donde el bot no es admin:** Aun así desactiva la respuesta a comandos. El bot no necesita ser admin para ser desactivado.
