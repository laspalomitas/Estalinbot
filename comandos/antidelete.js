import { downloadMediaMessage } from '@yui-bails/yui-bails'

const cache = new Map()   // id del mensaje -> mensaje guardado
const activos = new Set() // grupos con antidelete activado
const MAX = 500
let escuchando = false

const TIPOS = {
  imageMessage: 'image',
  videoMessage: 'video',
  audioMessage: 'audio',
  stickerMessage: 'sticker'
}

async function reenviar(sock, jid, msg) {
  const autor = msg.key.participant || msg.key.remoteJid
  const aviso = `🕵️ @${autor.split('@')[0]} borró este mensaje 👀`
  const contenido = msg.message
  const texto = contenido.conversation || contenido.extendedTextMessage?.text

  if (texto) {
    return sock.sendMessage(jid, { text: `${aviso}\n\n${texto}`, mentions: [autor] })
  }

  const tipo = TIPOS[Object.keys(contenido)[0]]
  if (!tipo) return

  try {
    const buffer = await downloadMediaMessage(
      msg, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage }
    )
    await sock.sendMessage(jid, { text: aviso, mentions: [autor] })
    const extra = tipo === 'audio' ? { mimetype: 'audio/mp4' } : {}
    await sock.sendMessage(jid, { [tipo]: buffer, ...extra })
  } catch {
    await sock.sendMessage(jid, { text: `${aviso}\n(No pude recuperar el archivo 😢)`, mentions: [autor] })
  }
}

function iniciar(sock) {
  if (escuchando) return
  escuchando = true

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      if (!msg.message) continue

      // Mensaje eliminado (protocolMessage tipo 0 = REVOKE)
      const proto = msg.message.protocolMessage
      if (proto && proto.type === 0) {
        const jid = msg.key.remoteJid
        const original = cache.get(proto.key.id)
        if (activos.has(jid) && original) {
          await reenviar(sock, jid, original)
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
  async run(sock, m, args) {
    const jid = m.key.remoteJid
    if (!jid.endsWith('@g.us')) {
      return sock.sendMessage(jid, { text: '🚫 Este comando solo funciona en grupos.' }, { quoted: m })
    }

    iniciar(sock)

    const opcion = (args[0] || '').toLowerCase()
    if (opcion === 'on') {
      activos.add(jid)
      return sock.sendMessage(jid, { text: '🕵️ Antidelete activado. Nadie borra nada sin que me entere 😎' }, { quoted: m })
    }
    if (opcion === 'off') {
      activos.delete(jid)
      return sock.sendMessage(jid, { text: '😴 Antidelete desactivado.' }, { quoted: m })
    }
    return sock.sendMessage(jid, { text: 'Uso: antidelete on / off' }, { quoted: m })
  }
}