// src/config/env.js
// Centraliza todas las variables de entorno.
// El resto del código importa desde aquí — nunca usa process.env directamente.

const required = (name) => {
  const val = process.env[name]
  if (!val) {
    console.error(`❌ Variable de entorno requerida no definida: ${name}`)
    process.exit(1)
  }
  return val
}

export const BOT_NUMBER  = required('BOT_NUMBER')
export const MONGO_URI   = required('MONGO_URI')
export const PREFIX      = process.env.PREFIX || '.'
export const WARN_LIMIT  = parseInt(process.env.WARN_LIMIT) || 3
export const NODE_ENV    = process.env.NODE_ENV || 'development'