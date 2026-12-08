import config from '../config.js'
import { trivias } from '../lib/datos.js'

export default {
  name: 'trivia',
  desc: 'Pregunta de Free Fire con botones',
  category: 'Juegos',
  async run({ sock, chat, m, reply }) {
    const p = config.prefix
    const i = Math.floor(Math.random() * trivias.length)
    const t = trivias[i]
    const texto = `🎮 *TRIVIA FREE FIRE*\n\n${t.p}`
    try {
      await sock.sendMessage(
        chat,
        {
          text: texto,
          footer: 'Toca tu respuesta',
          buttons: t.o.map((op, n) => ({ text: op, id: `${p}resp ${i} ${n}` }))
        },
        { quoted: m }
      )
    } catch {
      const lista = t.o.map((op, n) => `${n + 1}. ${op}`).join('\n')
      await reply(`${texto}\n\n${lista}\n\nResponde con ${p}resp ${i} y el número menos 1 (ej: ${p}resp ${i} 0)`)
    }
  }
}