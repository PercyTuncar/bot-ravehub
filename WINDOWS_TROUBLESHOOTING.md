# Troubleshooting en Windows

## Síntoma

```
❌ Error conectando a MongoDB: querySrv ECONNREFUSED _mongodb._tcp.ravehubcluster.hug0s8o.mongodb.net
```

## Diagnóstico

Este error ocurre en Windows cuando Node.js intenta resolver registros DNS de tipo **SRV** (usados por `mongodb+srv://`). La consulta SRV es bloqueada por:

- Windows Defender Firewall (regla de salida)
- Antivirus de terceros (Avast, Kaspersky, etc.)
- Redes corporativas con filtrado DNS
- Bug en Node.js v22 en Windows con ciertas configuraciones de red

Aunque `nslookup` funcione desde CMD/PowerShell, **Node.js usa su propio resolvedor DNS** que puede ser interceptado por el firewall.

## Solución 1 — Usar URI NO-SRV (Más simple y recomendada)

En MongoDB Atlas:

1. Ve a **Connect** → **Connect your application**
2. Cambia **SRV** de `Yes` a **`No`**
3. Copia la URI de conexión que aparece (contiene 3 hosts separados por comas)
4. Reemplaza tu `.env`:

```env
# Antes (SRV - problemático en Windows)
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/botdb

# Después (NO-SRV - funciona en Windows)
MONGO_URI=mongodb://user:pass@host1:27017,host2:27017,host3:27017/botdb?ssl=true&replicaSet=atlas-xxxx-shard-0&authSource=admin&retryWrites=true&w=majority
```

**Importante:** La URI NO-SRV incluye `replicaSet`, `ssl=true`, y `authSource=admin`. Asegúrate de copiarla exactamente como Atlas la genera.

## Solución 2 — Usar WSL2 o Git Bash (Ambiente Linux)

Windows Subsystem for Linux (WSL2) maneja SRV correctamente:

```bash
# En WSL2 (Ubuntu)
cd /mnt/c/Users/tunca/OneDrive/Desktop/Github/bot-ravehub
npm install
npm start
```

O usa **Git Bash** (instala Git para Windows):
```bash
cd /c/Users/tunca/OneDrive/Desktop/Github/bot-ravehub
npm start
```

**Nota:** Git Bash a veces también tiene problemas con el resolvedor DNS interno de Node. WSL2 es más confiable.

## Solución 3 — Cambiar a Node.js 20 LTS

Node.js 22 en Windows tiene reportes de problemas con DNS SRV (ver: nodejs/node#52732). Descarga e instala **Node.js 20.18.1 LTS** desde https://nodejs.org

```bash
node --version  # Verificar sea v20.x
npm start
```

## Solución 4 — Desactivar Windows Defender Firewall (temporal)

Para diagnosticar si el firewall es el problema:

1. Abre **Windows Security** → **Firewall & network protection**
2. Haz clic en **"Domain network"** (o Private/Public según tu red)
3. Desactiva **"Microsoft Defender Firewall"**
4. Ejecuta el bot: `npm start`

**Si funciona**, el firewall está bloqueando. Para solucionar permanentemente:

- Crea una regla de salida que permita `node.exe` en el puerto 53/UDP (DNS) o
- Mantén el firewall activo y añade excepción para tu carpeta de proyecto, o
- Usa la solución 1 (URI NO-SRV) que evita consultas SRV por completo.

## Solución 5 — Cambiar DNS a 8.8.8.8 (Google DNS)

1. **Settings** → **Network & Internet** → **Change adapter options**
2. Click derecho en tu Wi-Fi/Ethernet → **Properties**
3. Selecciona **"Internet Protocol Version 4 (TCP/IPv4)"** → **Properties**
4. Usa estos DNS:
   - Preferred: `8.8.8.8`
   - Alternate: `8.8.4.4`
5. OK → Reinicia la PC
6. Intenta `npm start` de nuevo

## Solución 6 — Usar un túnel DNS (como Cloudflare Warp)

Instala Cloudflare Warp (1.1.1.1) que maneja mejor las consultas SRV:
- https://1.1.1.1/

## Verificación rápida

Para confirmar que el problema es SRV, ejecuta este script Node:

```javascript
// test-dns-srv.js
import { resolve } from 'dns/promises'

resolve('_mongodb._tcp.ravehubcluster.hug0s8o.mongodb.net')
  .then(records => console.log('SRV records:', records))
  .catch(err => console.error('DNS Error:', err.message))
```

Ejecuta:
```bash
node test-dns-srv.js
```

- Si falla con `ENOTFOUND` o `ECONNREFUSED` → confirms SRV blocking.
- Si funciona → el problema está en Mongoose/MongoDB driver, no en DNS.

## Recomendación final

**Para desarrollo en Windows:** Usa **WSL2 + Node 20 LTS**. Es el entorno más estable y similar a Linux (producción EC2).

**Para producción en EC2:** No tendrás este problema (Linux maneja SRV nativamente).

## Resumen de pasos más rápidos

1. **Opción A (recomendada):** Generar URI NO-SRV en Atlas y reemplazar en `.env`.
2. **Opción B:** Abrir WSL2 y ejecutar desde allí.
3. **Opción C:** Instalar Node 20 LTS y probar.

Cualquiera de estas debería resolver el error.
