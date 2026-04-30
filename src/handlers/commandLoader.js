// src/handlers/commandLoader.js
// Lee dinámicamente todas las subcarpetas de src/commands/ y carga cada archivo .js como un comando.
// Registra tanto el nombre principal como todos los aliases.
// Se ejecuta UNA SOLA VEZ al inicio del bot.

import { readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export async function loadCommands() {
  const commands = new Map()
  const commandsPath = join(__dirname, '../commands')

  const categories = readdirSync(commandsPath, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)

  for (const category of categories) {
    const categoryPath = join(commandsPath, category)
    const files = readdirSync(categoryPath).filter(f => f.endsWith('.js'))

    for (const file of files) {
      const filePath = join(categoryPath, file)
      const mod = await import(pathToFileURL(filePath).href)
      const command = mod.default

      if (!command || !command.name) {
        console.warn(`⚠️ Archivo de comando sin exportación válida: ${filePath}`)
        continue
      }

      commands.set(command.name.toLowerCase(), command)

      if (Array.isArray(command.aliases)) {
        for (const alias of command.aliases) {
          commands.set(alias.toLowerCase(), command)
        }
      }
    }
  }

  console.log(`✅ ${new Set([...commands.values()]).size} comandos cargados (${commands.size} entradas incluyendo aliases).`)
  return commands
}