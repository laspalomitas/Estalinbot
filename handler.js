import config from './config.js'
import { commands, list } from './lib/loader.js'

const lastUse = new Map()

// Respuesta de botones "native flow" (los que se pintan con la bails)
function nativeFlowId(msg) {
  const raw = msg.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
  if (!raw) return ''
  try {
    return JSON.parse(raw).id || ''
  } catch {
    return ''
  }
}

function extractText(message) {
  const msg = message.ephemeralMessage?.message || message.viewOnceMessage?.message || message
  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    msg.buttonsResponseMessage?.selectedButtonId ||
    msg.listResponseMessage?.singleSelectReply?.selectedRowId ||
    nativeFlowId(msg) ||
    ''
  )
}

export async function handle(sock, m) {
  try {
    if (!m.message || m.key.remoteJid === 'status@broadcast') return

    const text = extractText(m.message)
    if (!text.startsWith(config.prefix)) return

    const [name, ...args] = text.slice(config.prefix.length).trim().split(/\s+/)
    const cmd = commands.get(name.toLowerCase())
    if (!cmd) return

    const chat = m.key.remoteJid
    const sender = m.key.participant || chat
    const senderNumber = (m.key.participantPn || m.key.senderPn || sender).split('@')[0].split(':')[0]
    const isOwner = m.key.fromMe || senderNumber === config.owner.number
    const reply = (t) => sock.sendMessage(chat, { text: t }, { quoted: m })

    if (cmd.owner && !isOwner) return reply('Este comando es solo para el owner.')

    if (!isOwner) {
      const key = `${sender}:${cmd.name}`
      const now = Date.now()
      if (now - (lastUse.get(key) || 0) < config.cooldownMs) return
      lastUse.set(key, now)
    }

    await cmd.run({
      sock, m, chat, sender, isOwner, args,
      text: args.join(' '),
      commands: list,
      reply
    })
  } catch (e) {
    console.error('Error en comando:', e)
  }
}