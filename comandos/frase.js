import { azar, frases } from '../lib/datos.js'

export default {
  name: 'frase',
  desc: 'Una frase gamer para el día',
  category: 'Diversión',
  async run({ reply }) {
    await reply(`💬 *FRASE GAMER*\n\n${azar(frases)}`)
  }
}