# Guía de Despliegue y Pruebas

Esta guía cubre dos flujos completos:
1. **Testing local** — cómo probar el bot en tu máquina de desarrollo
2. **Despliegue en EC2** — cómo poner el bot en producción 24/7 en AWS

---

## Parte A — Probar el Bot en Local

### A.1 Prerrequisitos

- Node.js ≥ 17 instalado (recomendado: Node 20 LTS)
- Una cuenta de MongoDB Atlas (tier M0 gratuito)
- Un número de teléfono (móvil o fijo) que recibirá WhatsApp (puede ser el mismo número que uses normalmente; el bot usará una sesión separada)

### A.2 Configuración inicial

```bash
# 1. Clona el repositorio o navega a la carpeta del proyecto
cd bot-ravehub

# 2. Instala dependencias
npm install

# 3. Copia el archivo de entorno de ejemplo
cp .env.example .env

# 4. Edita .env con tus valores:
#    PREFIX       — Prefijo de comandos (. por defecto)
#    BOT_NUMBER   — Tu número SIN el signo +, con código de país
#                   Ejemplo Perú: 51999999999
#                   Ejemplo Colombia: 573001234567
#    MONGO_URI    — URI de conexión de MongoDB Atlas
#    WARN_LIMIT   — Número de warns antes de expulsar (3 por defecto)
#    NODE_ENV     — development (para pruebas)
nano .env   # o usa tu editor preferido
```

### A.3 Primera ejecución — Escaneo del QR

```bash
# Inicia el bot
npm start
```

**Output esperado:**

```
Usando WA v2.xx.xx, isLatest: false
✅ MongoDB conectado exitosamente.
✅ 8 comandos cargados (12 entradas incluyendo aliases).

📱 Escanea este QR con WhatsApp en tu teléfono:
┌─────────────────────┐
│█████████████████████│
│█                  ██│
...
└─────────────────────┘
```

**Pasos:**
1. Abre WhatsApp en tu teléfono.
2. Ve a **Ajustes → Dispositivos vinculados → Vincular un dispositivo**.
3. Escanea el QR mostrado en la terminal.
4. WhatsApp mostrará "√ Dispositivo vinculado" y se cerrará la sesión web (comportamiento normal).

**En la terminal** deberías ver:

```
✅ Bot conectado a WhatsApp exitosamente.
```

Si ves el mensaje de advertencia sobre `BOT_NUMBER`, asegúrate de que el número en `.env` coincida exactamente con el número que escaneaste.

### A.4 Probar comandos básicos

Añade el bot a un grupo de WhatsApp donde seas admin (para comandos admin-only).

**Comandos de prueba:**

| Comando | Descripción | Debería… |
|---|---|---|
| `.ranking` | Ver top 10 usuarios | Mostrar lista vacía (aún no hay mensajes) |
| `.perfil` | Ver tu perfil | Mostrar tu perfil recién creado con 0 mensajes |
| `.stats` | Stats RPG | Mostrar nivel 1, 0 XP, vida 100/100 |
| `.tag` | Mencionar a todos | Mencionar a todos (solo si el bot es admin del grupo) |
| `.ping` | Verificar estado | Responder con latencia, uptime, memoria |
| `.grouplist` | Listar grupos | Mostrar lista de grupos (solo en DM del bot) |

**Enviar algunos mensajes** en el grupo para que el contador de mensajes se incremente automáticamente. Luego vuelve a ejecutar `.ranking` para ver cambios.

### A.5 Probar sistema de warns

1. **Como admin, advierte a un usuario:**

   ```
   .warn @Usuario Spam en el chat
   ```

   Respuesta esperada:
   ```
   ⚠️ WARN 1/3
   👤 Usuario: @usuario
   📋 Motivo: Spam en el chat
   👮 Admin: @tuusuario
   📅 Fecha: 27/04/2026, 16:30:45
   ```

2. **Verifica el perfil del usuario** (`.perfil @Usuario` o reply con `.perfil`):
   - La barra de warns debe mostrar `⚠️⚠️⚠️▪️▪️` (si WARN_LIMIT=5) o similar.

3. **Eliminar el último warn** (comando `.unwarn` reply al usuario):
   ```
   .unwarn
   ```
   (usando reply al mensaje del usuario)

   Respuesta esperada:
   ```
   ✅ Warn eliminado.
   👤 @usuario tiene 0 warn(s) restante(s).
   ```

4. **Dar warns hasta el límite** (ej: 3 warns si WARN_LIMIT=3):
   - En el tercer warn, si el bot es admin del grupo, **expulsará automáticamente** al usuario:
     ```
     🚫 @usuario fue expulsado por acumular 3 warns.
     ```
   - Si el bot **no es admin**, mostrará:
     ```
     ⚠️ @usuario alcanzó 3 warns pero el bot no es admin del grupo y no puede expulsarlo.
     ```

### A.6 Probar expulsión manual

```
.kick @Usuario
```

El bot intentará expulsar al usuario. Si no es admin del grupo, mostrará error amigable:
```
⚠️ El bot necesita ser administrador del grupo para expulsar usuarios.
```

### A.5 Probar sistema de warns

[ ... contenido existente ... ]

### A.6 Probar activación/desactivación por grupo

Los comandos `.boton`, `.botoff` y `.grouplist` solo funcionan en el **DM del bot** (tu chat privado con el número del bot).

#### Paso 1 — Obtener lista de grupos

1. Abre el chat contigo mismo (el número del bot).
2. Envía:
   ```
   .grouplist
   ```
3. Deberías recibir una lista formateada con todos los grupos donde el bot está, incluyendo ID, nombre, miembros, si es admin, etc.
4. Copia el `ID` de uno de los grupos (ej: `120363012345678901@g.us`).

#### Paso 2 — Desactivar el bot en un grupo

1. En el DM del bot, envía:
   ```
   .botoff 120363012345678901@g.us
   ```
   (reemplaza con el ID real)
2. Respuesta esperada:
   ```
   ✅ Bot DESACTIVADO en el grupo:
   📌 Nombre: Mi Comunidad
   🔑 ID: 120363012345678901@g.us
   📊 Estado: Apagado
   ```
3. Ve al grupo y envía `.ping`.
4. **Resultado:** El bot NO responde (pero el mensaje SÍ se loguea en consola). El bot está silenciado en ese grupo.
5. En consola verás solo tu mensaje, sin respuesta del bot.

#### Paso 3 — Reactivar el bot

1. En DM:
   ```
   .boton 120363012345678901@g.us
   ```
2. Respuesta:
   ```
   ✅ Bot ACTIVADO en el grupo:
   📌 Nombre: Mi Comunidad
   🔑 ID: 120363012345678901@g.us
   📊 Estado: Encendido
   ```
3. En el grupo, envía `.ping` → ahora debería responder normalmente.

#### Paso 4 — Verificar en base de datos

Conéctate a MongoDB Atlas y revisa la colección `groups`:

```javascript
db.groups.find({ jid: "120363012345678901@g.us" })
```

Debe mostrar `active: true` o `false` según el último comando.

---

### A.7 Manejo de reconexiones

Para probar reconexiones:
- Cierra WhatsApp Web en el teléfono (forzando desconexión).
- El bot debería reconectarse automáticamente mostrando "🔄 Reconectando..." y luego el QR si es necesario.
- Si la sesión se invalida (logout), el bot mostrará:
  ```
  ❌ Sesión terminada permanentemente (401).
  Elimina la carpeta auth_info_baileys/ y reinicia el bot.
  ```

### A.8 Comprobaciones de calidad

- **Logs de DB**: Revisa MongoDB Atlas para ver documentos `users` creados automáticamente.
- **Contador de mensajes**: Envía 20 mensajes en el grupo; luego `.ranking` debe reflejar el conteo.
- **Self-execution**: Si envías un comando desde el número del bot (ej: desde WhatsApp Web vinculado al mismo número), el bot puede ejecutarse a sí mismo — verifica que los mensajes se registren correctamente.

---

## Parte B — Desplegar en EC2 (AWS) y Dejarlo Activo 24/7

### B.1 Requisitos previos

- Cuenta de AWS (nivel gratuito OK)
- Clave SSH para acceder a la instancia
- Número de WhatsApp para el bot (puede ser un número virtual SIP/teléfono dedicado)
- URI de MongoDB Atlas (tier M0 gratuito o superior)

### B.2 Crear instancia EC2

1. **Ingresa a la consola de AWS** → EC2 → "Instances" → "Launch instances"

2. **Configuración de la instancia:**
   - **Name:** `whatsapp-bot` (o el nombre que prefieras)
   - **AMI:** `Ubuntu Server 22.04 LTS` (o 24.04) — gratuita
   - **Instance type:** `t2.micro` (gratuito) o `t3.micro`
   - **Key pair:** Selecciona tu clave SSH existente o crea una nueva
   - **Security group:** Crear nuevo:
     - SSH (puerto 22) — solo tu IP (recomendado) o 0.0.0.0/0 (menos seguro)
     - HTTP (80) — opcional (si quieres frontend)
     - HTTPS (443) — opcional
   - **Advanced details → User data:** (IMPORTANTE) Pega el script de bootstrap:

   ```bash
   #!/bin/bash
   set -e

   # 1. Actualizar e instalar dependencias del sistema
   apt-get update -y
   apt-get install -y git curl wget gnupg build-essential

   # 2. Instalar Node.js 20.x (LTS) desde NodeSource
   curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
   apt-get install -y nodejs

   # 3. Verificar instalación
   node --version  # debe ser v20.x
   npm --version

   # 4. Crear usuario no-root para ejecutar el bot (buena práctica)
   useradd -m -s /bin/bash botuser
   echo "botuser ALL=(ALL) NOPASSWD:ALL" >> /etc/sudoers

   # 5. Clonar el repositorio (ajusta la URL)
   git clone https://github.com/tu-usuario/tu-repo-whatsapp-bot.git /home/botuser/bot
   chown -R botuser:botuser /home/botuser/bot

   # 6. Instalar dependencias como botuser
   cd /home/botuser/bot
   sudo -u botuser npm ci --only=production

   # 7. Configurar variables de entorno (accederás a EC2 para editar .env)
   # No se crea .env aquí por seguridad; lo haremos manualmente vía SSH

   # 8. Crear servicio systemd para mantener el bot activo 24/7
   cat > /etc/systemd/system/whatsapp-bot.service << 'EOF'
   [Unit]
   Description=WhatsApp Bot Core
   Documentation=https://github.com/tu-usuario/tu-repo
   After=network-online.target
   Wants=network-online.target

   [Service]
   Type=simple
   User=botuser
   WorkingDirectory=/home/botuser/bot
   EnvironmentFile=/home/botuser/bot/.env
   ExecStart=/usr/bin/node src/index.js
   Restart=always
   RestartSec=10
   StandardOutput=journal
   StandardError=journal

   # Límites de recursos (opcional)
   MemoryLimit=500M
   CPUQuota=50%

   [Install]
   WantedBy=multi-user.target
   EOF

   # 9. Habilitar y arrancar el servicio
   systemctl daemon-reload
   systemctl enable whatsapp-bot.service
   systemctl start whatsapp-bot.service

   # 10. Verificar estado
   echo "=== Estado del servicio ==="
   systemctl status whatsapp-bot.service --no-pager -l
   ```

   **Nota:** Reemplaza `https://github.com/tu-usuario/tu-repo-whatsapp-bot.git` con la URL real de tu repositorio.

3. **Launch the instance.**
   - Anota la **Public IPv4** (ej: `3.94.12.45`).

### B.3 Conectar por SSH

```bash
#Desde tu terminal local (Linux/Mac/WSL/PowerShell):
ssh -i "ruta/a/tu-llave.pem" ubuntu@<PUBLIC_IPV4>
# Ejemplo:
ssh -i ~/.ssh/aws-key.pem ubuntu@3.94.12.45
```

### B.4 Configurar variables de entorno en EC2

```bash
# Ya dentro de la instancia como ubuntu (o botuser):
cd /home/botuser/bot

# Edita el .env (usa nano, vim o el editor que prefieras)
nano .env
```

**Contenido de `.env` en EC2:**

```env
PREFIX=.
BOT_NUMBER=51999999999          # Tu número del bot
MONGO_URI=mongodb+srv://...    # URI de MongoDB Atlas
NODE_ENV=production
WARN_LIMIT=3
```

Guarda y sale (`Ctrl+X`, `Y`, `Enter` en nano).

**Importante:** Asegúrate de que el archivo `.env` se cree **dentro** de `/home/botuser/bot/`. El servicio systemd leerá `EnvironmentFile` desde ahí.

### B.5 Configurar permisos

```bash
# Dar permisos al usuario botuser
chown -R botuser:botuser /home/botuser/bot
chmod 600 /home/botuser/bot/.env   # solo lectura para el dueño
```

### B.6 Arrancar el servicio

```bash
# Iniciar el bot (si no se inició por user data)
sudo systemctl start whatsapp-bot.service

# Ver logs en tiempo real
sudo journalctl -u whatsapp-bot.service -f

# O ver los últimos 100 lines
sudo journalctl -u whatsapp-bot.service -n 100 --no-pager
```

**Output esperado en logs:**

```
... Usando WA v2.xx.xx, isLatest: false
... ✅ MongoDB conectado exitosamente.
... ✅ 8 comandos cargados (12 entradas incluyendo aliases).
... 📱 Escanea este QR con WhatsApp en tu teléfono:
... [código QR en texto plano]
```

### B.7 Escanear el QR en EC2

El bot está corriendo en headless (sin interfaz gráfica). Para escanear el QR:

**Opción 1 — Copiar QR desde logs (recomendado):**
1. En tu terminal local (no la EC2), ejecuta:
   ```bash
   ssh -i "llave.pem" ubuntu@<IP> "sudo journalctl -u whatsapp-bot.service -n 50" | tail -20
   ```
2. Copia el bloque del QR (los caracteres ASCII `█`, `▓`, `▒`, etc.).
3. Pégualo en un archivo de texto local para visualizarlo.
4. Escanea con WhatsApp.

**Opción 2 — Reenviar QR por email o Slack (automático):**
Puedes modificar `index.js` para que, en lugar de imprimir el QR en consola, lo envíe por email o una API cuando detecte `connection.update` con `qr`. Ejemplo mínimo:

```javascript
// Dentro de sock.ev.on('connection.update'):
if (qr) {
  console.log('QR generado — enviando por correo...')
  // Aquí llamar a una función sendQRByEmail(qr) usando nodemailer
}
```

**Recomendación:** Para primera vez, usa Opción 1 (copiar logs).

### B.8 Persistencia 24/7

El servicio systemd garantiza:
- **Auto-reinicio** si el proceso cae
- **Arranque automático** al reboot
- **Logs centralizados** en `journalctl`

Comandos de gestión:

| Comando | Propósito |
|---|---|
| `sudo systemctl status whatsapp-bot` | Ver estado actual |
| `sudo systemctl restart whatsapp-bot` | Reiniciar (útil si hay error de memoria) |
| `sudo systemctl stop whatsapp-bot` | Detener |
| `sudo systemctl disable whatsapp-bot` | Deshabilitar arranque automático |
| `sudo journalctl -u whatsapp-bot -f` | Ver logs en vivo |
| `sudo journalctl -u whatsapp-bot --since "2 hours ago"` | Logs recientes |

### B.9 Monitoreo y alertas

#### Uso de recursos
```bash
# Memoria y CPU
htop
# O
ps aux | grep node

# Espacio en disco
df -h

# Logs del bot
sudo journalctl -u whatsapp-bot -n 200 --no-pager
```

#### Reinicio automático si falla

El `Restart=always` en el systemd服务 ya lo hace. Para ajustar:
```bash
sudo systemctl edit whatsapp-bot.service
```
Agrega:
```
[Service]
RestartSec=5
StartLimitIntervalSec=60
StartLimitBurst=3
```
Esto reintenta cada 5s, hasta 3 intentos por minuto.

#### Alertas por email (opcional)

Instala `mailutils` y configura un relay SMTP (ej: Gmail) para enviar alertas de `journalctl` cuando el servicio falle.

### B.10 Actualizar el bot en EC2

Cuando haya cambios en el repositorio:

```bash
# 1. Conectar por SSH
ssh -i "llave.pem" ubuntu@<IP>

# 2. Ir al directorio
cd /home/botuser/bot

# 3. Pull de cambios
sudo -u botuser git pull origin main

# 4. Instalar nuevas dependencias (si las hubiera)
sudo -u botuser npm ci --only=production

# 5. Reiniciar el servicio
sudo systemctl restart whatsapp-bot.service

# 6. Verificar que arrancó
sudo systemctl status whatsapp-bot.service
```

### B.11 Copia de seguridad de la sesión

La carpeta `auth_info_baileys/` contiene las credenciales cifradas de la sesión. **Respáldala** para evitar perder la sesión si la instancia se destruye:

```bash
# En EC2, comprimir la carpeta
tar -czf auth_backup_$(date +%Y%m%d).tar.gz auth_info_baileys/

# Descargar a tu máquina local
scp -i "llave.pem" ubuntu@<IP>:/home/botuser/bot/auth_backup_20260427.tar.gz ./backup/
```

Para restaurar en una nueva instancia:
```bash
tar -xzf auth_backup_20260427.tar.gz
chown -R botuser:botuser auth_info_baileys/
sudo systemctl restart whatsapp-bot.service
```

### B.12 Mantener Node.js actualizado

EC2 con user data instala Node.js 20.x. Para actualizar a versiones mayores (ej: 22):
```bash
# En EC2
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version  # verificar
```

Luego reinicia el bot:
```bash
sudo systemctl restart whatsapp-bot.service
```

---

## Glosario de Comandos Útiles

### Comandos locales (desarrollo)

| Comando | Descripción |
|---|---|
| `npm start` | Inicia el bot (modo producción) |
| `npm run dev` | Inicia con `--watch` (recarga automática, solo desarrollo) |
| `node --check src/index.js` | Verifica sintaxis sin ejecutar |
| `npm audit fix` | Corrige vulnerabilidades de dependencias |

### Comandos EC2 (SSH)

| Comando | Descripción |
|---|---|
| `ssh -i key.pem ubuntu@IP` | Conectar a la instancia |
| `sudo systemctl status whatsapp-bot` | Estado del servicio |
| `sudo journalctl -u whatsapp-bot -f` | Logs en tiempo real |
| `sudo systemctl restart whatsapp-bot` | Reiniciar el bot |
| `sudo tail -f /var/log/auth.log` | Logs de autenticación SSH (útil para detectar intrusiones) |
| `df -h` | Espacio en disco disponible |
| `free -h` | Uso de RAM |
| `uptime` | Tiempo encendido y carga del sistema |

---

## Solución de Problemas Comunes

| Problema | Diagnóstico | Solución |
|---|---|---|
| **No aparece QR** | Revisar logs: `sudo journalctl -u whatsapp-bot.service -n 50` | Verificar que `BOT_NUMBER` esté bien configurado; eliminar `auth_info_baileys/` y reiniciar |
| **Bot se desconecta cada 5 min** | `DisconnectReason` 408 (timeout) | Verificar que la instancia EC2 tenga acceso saliente a WhatsApp (puertos 443, 5222); si hay firewall/VPC, abrir |
| **MongoDB no conecta** | Error en logs de MongoDB | Verificar que `MONGO_URI` sea accesible desde EC2 (IP whitelist en Atlas) |
| **Comandos no responden** | Mensajes entran pero no hay respuesta | Revisar que el bot sea admin en el grupo (si el comando requiere admin); verificar `messageHandler` en logs |
| **Alto uso de CPU** | `htop` muestra nodejs al 100% | Posible bucle en un comando; reiniciar servicio, revisar código del último comando agregado |
| **Se llena el disco** | `df -h` muestra 100% en `/` | Los logs de systemd pueden crecer; rotar logs con `journalctl --vacuum-time=7d` (conserva últimos 7 días) |
| **Sesión invalidada (401)** | Logs muestran `loggedOut` | Eliminar `auth_info_baileys/` y reiniciar el bot; reescaneo de QR necesario |

---

## Consideraciones de Seguridad en EC2

1. **Nunca expose el puerto 22 (SSH) al mundo** — usa security group que permita solo tu IP.
2. **Usa un usuario no-root** (`botuser` en este caso) para ejecutar el proceso.
3. **No guardes credenciales en el código** — todas las claves van en `.env`.
4. **Habilita MFA** en la cuenta AWS root.
5. **Backup periódico** de `auth_info_baileys/` y base de datos MongoDB Atlas.
6. **Rotar secrets** (BOT_NUMBER, MONGO_URI) cada 3-6 meses.

---

## Checklist Final

**Antes de desplegar a producción:**

- [ ] Variables de entorno configuradas correctamente (`.env`)
- [ ] MongoDB Atlas con IP whitelist que incluya la IP de EC2 (o 0.0.0.0/0 para pruebas)
- [ ] Bot number verificado y capaz de recibir WhatsApp (no número virtual restringido)
- [ ] Bot es admin en los grupos donde debe ejecutar comandos admin-only
- [ ] `WARN_LIMIT` establecido según política del grupo
- [ ] Servicio systemd creado y habilitado
- [ ] Backup de `auth_info_baileys/` programado (cron diario)
- [ ] Monitoreo básico configurado (ej: cron que envié `systemctl status` por email cada 6h)

---

**Listo.** Tu bot está ahora corriendo en EC2 24/7, con auto-reinicio, logs centralizados y despliegue reproducible.
