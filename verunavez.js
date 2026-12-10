import { downloadMediaMessage, getContentType } from '@yui-bails/yui-bails'

// Pon aquí tu número con código de país, sin + ni espacios, ej: "521234567890@s.whatsapp.net"
const MI_NUMERO = 'TU_NUMERO@s.whatsapp.net'

export function registrarVerUnaVez(sock) {
  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const m of messages) {
      if (!m.message) continue

      const tipo = getContentType(m.message)
      const inner = m.message[tipo]

      // Solo nos interesa si es imagen, video o audio marcado como "una sola vez"
      if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(tipo)) continue
      if (!inner?.viewOnce) continue

      const buffer = await downloadMediaMessage(
        m,
        'buffer',
        {},
        { reuploadRequest: sock.updateMediaMessage }
      )

      const autor = m.key.participant || m.key.remoteJid
      const chatNombre = m.key.remoteJid.endsWith('@g.us') ? 'un grupo' : 'un chat privado'
      const caption = inner.caption || ''

      await sock.sendMessage(MI_NUMERO, {
        text: `👀 *Ver una sola vez* recuperado\nDe: ${autor.split('@')[0]}\nChat: ${chatNombre}`,
      })

      if (tipo === 'imageMessage') {
        await sock.sendMessage(MI_NUMERO, { image: buffer, caption })
      }
      if (tipo === 'videoMessage') {
        await sock.sendMessage(MI_NUMERO, { video: buffer, caption })
      }
      if (tipo === 'audioMessage') {
        await sock.sendMessage(MI_NUMERO, { audio: buffer, mimetype: 'audio/mp4' })
      }
    }
  })
}