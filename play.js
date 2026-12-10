import axios from 'axios'
import yts from 'yt-search'
import { config } from '../config.js'

export default {
  comando: ['play', 'musica', 'cancion'],
  descripcion: 'Busca y descarga una canción por nombre',
  async execute(m, { sock, args }) {
    const texto = args.join(' ')

    if (!texto) {
      return sock.sendMessage(m.key.remoteJid, {
        text: `❌ Dime el nombre de la canción.\n\nEjemplo:\n${config.prefix}play bad bunny monaco`,
      }, { quoted: m })
    }

    await sock.sendMessage(m.key.remoteJid, { text: `🔎 Buscando *${texto}*...` }, { quoted: m })

    try {
      const { videos } = await yts(texto)
      if (!videos || videos.length === 0) {
        return sock.sendMessage(m.key.remoteJid, { text: '❌ No encontré ninguna canción con ese nombre.' }, { quoted: m })
      }

      const video = videos[0]
      const info = `🎵 *${video.title}*\n⏱️ Duración: ${video.timestamp}\n👀 Vistas: ${video.views.toLocaleString()}`

      await sock.sendMessage(m.key.remoteJid, { text: `${info}\n\n⏳ Descargando audio...` }, { quoted: m })

      // API pública de conversión (yt -> mp3)
      const { data } = await axios.get('https://api.vreden.my.id/api/ytmp3', {
        params: { url: video.url },
      })

      const audioUrl = data?.result?.download?.url
      if (!audioUrl) {
        return sock.sendMessage(m.key.remoteJid, { text: '❌ No pude generar el audio, intenta de nuevo en unos segundos.' }, { quoted: m })
      }

      const { data: buffer } = await axios.get(audioUrl, { responseType: 'arraybuffer' })

      await sock.sendMessage(m.key.remoteJid, {
        audio: Buffer.from(buffer),
        mimetype: 'audio/mp4',
        fileName: `${video.title}.mp3`,
      }, { quoted: m })
    } catch (e) {
      console.error(e)
      await sock.sendMessage(m.key.remoteJid, {
        text: '❌ Ocurrió un error al descargar la canción. Intenta con otro nombre o más tarde.',
      }, { quoted: m })
    }
  },
}