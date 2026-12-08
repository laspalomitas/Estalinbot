import { readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../comandos')

export const commands = new Map()

for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
  try {
    const { default: cmd } = await import(pathToFileURL(path.join(dir, file)).href)
    if (!cmd?.name || typeof cmd.run !== 'function') throw new Error('falta name o run')
    for (const name of [cmd.name, ...(cmd.alias || [])]) commands.set(name, cmd)
  } catch (e) {
    // Un comando roto no tumba al bot: se salta y se avisa en consola
    console.error(`⚠️ No se pudo cargar comandos/${file}: ${e.message}`)
  }
}

export const list = [...new Set(commands.values())]