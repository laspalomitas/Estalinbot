import config from '../config.js'
import { aOpus, aWebp, buscarMedio, conMetadatos, descargar, duracion, enviarStickerSonido, hayFfmpeg } from '../lib/stickers.js'

const SEG_MAX = 15 // duración máxima del sticker (el servidor tiene poca memoria)
const MAX_ARCHIVO = 15 * 1024 * 1024
const ocupados = new Set() // una conversión a la vez por persona

const guia = (p) =>
  `╭───────────────🎶\n` +
  `│ *STICKER CON SONIDO*\n` +
  `├───────────────\n` +
  `│ 🎬 Responde a un *video* o *audio* con ${p}saudio\n` +
  `│ ⏱️ Hasta ${SEG_MAX} s · cuadrado · volumen alto\n` +
  `│ ✨ Extras: *completo* (sin recortar) · *5-12* (tramo en segundos) · nombre del pack\n` +
  `│ 💡 Ejemplo: ${p}saudio 3-10 MiPack\n` +
  `╰───────────────🎶`

/** Opciones en cualquier orden al inicio: completo · 5-12 (tramo). Lo que sobra es el nombre del pack. */
function leerOpciones(args) {
  const op = { completo: false, desde: 0, hasta: 0, pack: '' }
  const resto = [...args]
  while (resto.length) {
    const t = resto[0]
    const tramo = t.match(/^(\d+(?:[.,]\d+)?)s?-(\d+(?:[.,]\d+)?)s?$/i)
    if (/^(completo|entero|full)$/i.test(t)) op.completo = true
    else if (tramo) {
      op.desde = Number(tramo[1].replace(',', '.'))
      op.hasta = Number(tramo[2].replace(',', '.'))
      if (!(op.hasta > op.desde)) return { error: 'El tramo va de menor a mayor, por ejemplo 5-12 (del segundo 5 al 12).' }
    } else break
    resto.shift()
  }
  op.pack = resto.join(' ').trim().slice(0, 40)
  return op
}

export default {
  name: 'saudio',
  alias: ['stickeraudio', 'stickersonido', 'ssonido', 'sa'],
  desc: 'Sticker con sonido: responde a un video o audio',
  category: 'Stickers',
  async run({ sock, m, chat, sender, args, reply }) {
    if (!(await hayFfmpeg())) return reply('❌ Falta ffmpeg en el servidor. Escribe `npm install` en la consola y reinicia el bot.')

    const medio = buscarMedio(m, chat)
    const mime = medio?.nodo?.mimetype || ''
    const esAudio = medio?.tipo === 'audioMessage' || /^audio\//.test(mime)
    const esVideo = medio?.tipo === 'videoMessage' || /^video\//.test(mime)
    if (!esAudio && !esVideo) return reply(guia(config.prefix))

    const op = leerOpciones(args)
    if (op.error) return reply(`❌ ${op.error}`)

    if (ocupados.has(sender)) return reply('⏳ Una a la vez, ¿sí? Termino el sticker anterior y sigo contigo.')
    ocupados.add(sender)
    try {
      if (Number(medio.nodo.fileLength) > MAX_ARCHIVO) return reply('❌ Ese archivo pesa demasiado (máximo 15 MB).')
      await reply('🎶 Preparando tu sticker con sonido…')

      const buffer = await descargar(sock, medio)
      const total = (await duracion(buffer)) || SEG_MAX
      if (op.desde >= total - 0.5) return reply(`❌ Ese ${esVideo ? 'video' : 'audio'} dura ${Math.round(total)} s: el tramo que pediste no existe.`)

      const tramo = Math.min(total, op.hasta || total) - op.desde
      const pedido = Math.min(SEG_MAX, tramo)

      const { webp: animacion, segundos } = await aWebp(buffer, { segundos: pedido, desde: op.desde, onda: esAudio, completo: op.completo })
      const audio = await aOpus(buffer, segundos, { desde: op.desde })

      const pack = op.pack ? `🎶 ${op.pack} 🎶` : `🎶 ${config.botName}`
      const autor = `👤 ${String(m.pushName || 'Usuario').slice(0, 30)}`
      const webp = conMetadatos(animacion, pack, autor)

      const como = await enviarStickerSonido(sock, chat, webp, audio, segundos, { quoted: m })
      if (segundos < pedido - 0.5) await reply(`✅ Para que cupiera en WhatsApp lo acorté a ${Math.round(segundos)} s.`)
      if (como === 'separado') await reply('✅ Mandé el sticker y su audio por separado: esta versión de WhatsApp o de la librería aún no recibe stickers con sonido.')
    } catch (error) {
      console.error(`saudio: ${error.message}`)
      await reply(`❌ No pude crear el sticker con sonido.\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`)
    } finally {
      ocupados.delete(sender)
    }
  }
}