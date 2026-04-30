# Solución MongoDB en Windows — Error `querySrv ECONNREFUSED`

## Diagnóstico rápido

Si ves este error al ejecutar `npm start`:

```
❌ Error conectando a MongoDB:
   Mensaje: querySrv ECONNREFUSED _mongodb._tcp.ravehubcluster.hug0s8o.mongodb.net
```

**El problema:** Node.js en Windows no puede resolver registros DNS de tipo SRV (usados por `mongodb+srv://`). Aunque el DNS funcione con `nslookup`, el resolvedor interno de Node.js falla debido a:
- Bug en el driver de MongoDB en Windows
- Firewall/antivirus que intercepta consultas DNS
- Configuración de red que bloquea SRV

---

## Solución definitiva (1 minuto)

### Paso 1 — Generar URI NO-SRV desde Atlas

1. Ve a **MongoDB Atlas** → Database → **Connect** (botón azul)
2. Selecciona **"Connect your application"**
3. Busca el toggle **SRV** → cambia de **`Yes`** a **`No`**
4. Copia **toda** la URI que aparece (empieza con `mongodb://`, NO `mongodb+srv://`)

Se verá algo así:

```
mongodb://percyedgartuncar_db_user:C2xTIGzcPB5WJ3PQ@ac-i24i3ht-shard-00-00.hug0s8o.mongodb.net:27017,ac-i24i3ht-shard-00-01.hug0s8o.mongodb.net:27017,ac-i24i3ht-shard-00-02.hug0s8o.mongodb.net:27017/botdb?ssl=true&replicaSet=atlas-ravehubcluster-shard-0&authSource=admin&retryWrites=true&w=majority
```

### Paso 2 — Reemplazar en `.env`

```diff
- MONGO_URI=mongodb+srv://percyedgartuncar_db_user:C2xTIGzcPB5WJ3PQ@ravehubcluster.hug0s8o.mongodb.net/botdb
+ MONGO_URI=mongodb://percyedgartuncar_db_user:C2xTIGzcPB5WJ3PQ@ac-i24i3ht-shard-00-00.hug0s8o.mongodb.net:27017,ac-i24i3ht-shard-00-01.hug0s8o.mongodb.net:27017,ac-i24i3ht-shard-00-02.hug0s8o.mongodb.net:27017/botdb?ssl=true&replicaSet=atlas-ravehubcluster-shard-0&authSource=admin&retryWrites=true&w=majority
```

### Paso 3 — Probar

```bash
npm start
```

**Deberías ver:**
```
✅ MongoDB conectado exitosamente.
📱 Escanea este QR...
```

---

## Alternativas

### Opción B — Usar WSL2 (Linux en Windows)

WSL2 no tiene este bug. Si prefieres mantener la URI SRV:

```bash
# Abre WSL2 (Ubuntu)
wsl

# Navega al proyecto
cd /mnt/c/Users/tunca/OneDrive/Desktop/Github/bot-ravehub

# Instala Node si es necesario
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Ejecuta
npm start
```

### Opción C — Cambiar DNS del sistema

1. **Settings** → **Network & Internet** → **Change adapter options**
2. Propiedades de tu conexión → **TCP/IPv4**
3. Usa DNS manual:
   - Preferred: `8.8.8.8`
   - Alternate: `8.8.4.4`
4. Reinicia PC y prueba `npm start`

---

## ¿Por qué NO-SRV funciona?

La URI `mongodb+srv://` requiere una consulta DNS especial (SRV) que resuelve a múltiples hosts. En Windows, Node.js a veces no puede hacer esta consulta por bugs en el resolvedor o por interferencia de seguridad.

La URI `mongodb://` **ya contiene todos los hosts explícitamente** — no necesita consulta SRV, por eso funciona siempre.

---

## ¿Sigues con el error?

1. Verifica que la URI esté **completa** (3 hosts separados por comas, puertos 27017)
2. Asegúrate de que en Atlas tengas agregada la IP `0.0.0.0/0` en **Network Access** (o al menos tu IP actual)
3. Prueba desde WSL2 para descartar problemas de Windows

Si nada funciona, comparte:
- La URI completa (oculta la contraseña)
- El error completo de `connection.js`
