import axios from 'axios'
import { config } from '../config.js'

export default {
  comando: ['fb', 'facebook'],
  descripcion: 'Descarga un video de Facebook a partir de su enlace',
  async execute(m, { sock, args }) {
    const url = args[0]

    if (!url || !url.includes('facebook.com')) {
      return sock.sendMessage(m.key.remoteJid, {
        text: `❌ Pásame un link válido de Facebook.\n\nEjemplo:\n${config.prefix}fb https://www.facebook.com/watch/?v=123456789`,
      }, { quoted: m })
    }

    await sock.sendMessage(m.key.remoteJid, { text: '⏳ Descargando video de Facebook...' }, { quoted: m })

    try {
      // Pedimos la versión móvil, que trae los enlaces directos del video en el HTML
      const { data: html } = await axios.get(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10)' },
      })

      const hdMatch = html.match(/"hd_src":"([^"]+)"/) || html.match(/hd_src:"([^"]+)"/)
      const sdMatch = html.match(/"sd_src":"([^"]+)"/) || html.match(/sd_src:"([^"]+)"/)

      const limpiar = (s) => s.replace(/\\\//g, '/')
      const videoUrl = hdMatch ? limpiar(hdMatch[1]) : sdMatch ? limpiar(sdMatch[1]) : null

      if (!videoUrl) {
        return sock.sendMessage(m.key.remoteJid, {
          text: '❌ No encontré el video en ese link. Puede ser privado o el formato cambió.',
        }, { quoted: m })
      }

      const { data: buffer } = await axios.get(videoUrl, { responseType: 'arraybuffer' })

      await sock.sendMessage(m.key.remoteJid, {
        video: Buffer.from(buffer),
        caption: '✅ Aquí está tu video de Facebook 🎥',
      }, { quoted: m })
    } catch (e) {
      console.error(e)
      await sock.sendMessage(m.key.remoteJid, {
        text: '❌ Ocurrió un error al descargar el video. Intenta con otro link.',
      }, { quoted: m })
    }
  },
}