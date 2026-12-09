import { downloadMediaMessage } from '@yui-bails/yui-bails'

// 👑 Número del owner (con código de país, sin + ni espacios)
const OWNER = '521234567890@s.whatsapp.net'

const cache = new Map() // id del mensaje -> mensaje guardado
const MAX = 1000
let activo = true
let escuchando = false

const TIPOS = {
  imageMessage: 'image',
  videoMessage: 'video',
  audioMessage: 'audio',
  stickerMessage: 'sticker'
}

function desenvolver(message) {
  return (
    message?.ephemeralMessage?.message ||
    message?.viewOnceMessage?.message ||
    message?.viewOnceMessageV2?.message ||
    message?.documentWithCaptionMessage?.message ||
    message
  )
}

async function reenviar(sock, jid, msg) {
  const esGrupo = jid.endsWith('@g.us')
  const autor = msg.key.participant || msg.key.remoteJid

  let chat = 'Chat privado'
  if (esGrupo) {
    chat = jid
    try {
      chat = (await sock.groupMetadata(jid)).subject
    } catch {}
  }

  const aviso =
    `🕵️ *Mensaje borrado*\n` +
    `💬 Chat: ${chat}\n` +
    `👤 De: +${autor.split('@')[0]}`

  const contenido = desenvolver(msg.message)
  const texto = contenido.conversation || contenido.extendedTextMessage?.text

  if (texto) {
    return sock.sendMessage(OWNER, { text: `${aviso}\n\n📝 ${texto}` })
  }

  const tipo = TIPOS[Object.keys(contenido)[0]]
  if (!tipo) return

  try {
    const buffer = await downloadMediaMessage(
      msg, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage }
    )
    await sock.sendMessage(OWNER, { text: aviso })
    const extra = tipo === 'audio' ? { mimetype: 'audio/mp4' } : {}
    await sock.sendMessage(OWNER, { [tipo]: buffer, ...extra })
  } catch {
    await sock.sendMessage(OWNER, { text: `${aviso}\n\n(No pude recuperar el archivo 😢)` })
  }
}

function iniciar(sock) {
  if (escuchando) return
  escuchando = true

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      if (!msg.message) continue
      if (msg.key.remoteJid === 'status@broadcast') continue

      // Mensaje eliminado para todos (protocolMessage tipo 0 = REVOKE)
      const proto = msg.message.protocolMessage
      if (proto && proto.type === 0) {
        const original = cache.get(proto.key.id)
        if (activo && original) {
          await reenviar(sock, msg.key.remoteJid, original)
          cache.delete(proto.key.id)
        }
        continue
      }

      // Guardar mensaje normal
      if (msg.key.fromMe) continue
      cache.set(msg.key.id, msg)
      if (cache.size > MAX) cache.delete(cache.keys().next().value)
    }
  })
}

export default {
  name: 'antidelete',
  alias: ['antieliminar'],
  async run(...params) {
    // Soporta run(sock, m, args) y run({ sock, m, args })
    const ctx = params[1] === undefined ? params[0] : null
    const sock = ctx ? (ctx.sock || ctx.conn || ctx.client) : params[0]
    const m = ctx ? (ctx.m || ctx.msg || ctx.message) : params[1]
    const args = ctx ? (ctx.args || []) : (params[2] || [])

    const jid = m.key.remoteJid
    iniciar(sock)

    const opcion = (args[0] || '').toLowerCase()
    if (opcion === 'on') {
      activo = true
      return sock.sendMessage(jid, { text: '🕵️ Antidelete activado en todos los chats.' }, { quoted: m })
    }
    if (opcion === 'off') {
      activo = false
      return sock.sendMessage(jid, { text: '😴 Antidelete desactivado.' }, { quoted: m })
    }
    return sock.sendMessage(jid, { text: 'Uso: antidelete on / off' }, { quoted: m })
  }
}