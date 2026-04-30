// src/database/connection.js
import mongoose from 'mongoose'
import { MONGO_URI } from '../config/env.js'

export async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI)
    console.log('✅ MongoDB conectado exitosamente.')
  } catch (error) {
    console.error('')
    console.error('❌ Error conectando a MongoDB:')
    console.error('   Mensaje:', error.message)
    console.error('')

    // Detectar error específico de resolución SRV en Windows
    if (error.message?.includes('querySrv') || error.message?.includes('ECONNREFUSED')) {
      console.error('🔧 Diagnóstico: Error de resolución DNS SRV en Windows.')
      console.error('   Causas comunes:')
      console.error('   • Antivirus/firewall (Windows Defender, etc.) bloqueando consultas DNS tipo SRV')
      console.error('   • Configuración de red corporativa/proxy que intercepta DNS')
      console.error('   • Bug en Node.js v22 en Windows con DNS SRV (usar Node 20 LTS)')
      console.error('')
      console.error('✅ Soluciones (elige una):')
      console.error('')
      console.error('1️⃣  Usar conexión NO-SRV (recomendado para Windows):')
      console.error('   - Ve a MongoDB Atlas → Connect → Advanced')
      console.error('   - Cambia "SRV" a "No"')
      console.error('   - Copia la URI de conexión que aparece (contiene múltiples hosts)')
      console.error('   - Reemplaza MONGO_URI en tu .env con esa cadena')
      console.error('')
      console.error('2️⃣  Probar desde WSL2 o Git Bash (Linux en Windows):')
      console.error('   - Abre WSL2 o Git Bash')
      console.error('   - Navega a la carpeta del proyecto')
      console.error('   - Ejecuta: npm start')
      console.error('   (En Linux/Unix el SRV funciona correctamente)')
      console.error('')
      console.error('3️⃣  Cambiar a Node.js 20 LTS (estable):')
      console.error('   - Node 22 en Windows tiene problemas reportados con DNS SRV')
      console.error('   - Descarga Node 20 desde nodejs.org')
      console.error('')
      console.error('4️⃣  Desactivar temporalmente antivirus/firewall para probar')
      console.error('   (Si funciona, añade excepción para node.exe)')
      console.error('')
      console.error('📋 Ejemplo de URI NO-SRV:')
      console.error('   mongodb://user:pass@host1:27017,host2:27017,host3:27017/dbname?ssl=true&replicaSet=atlas-xxxx-shard-0&authSource=admin&retryWrites=true&w=majority')
    }

    process.exit(1)
  }
}