import { azar, retos } from '../lib/datos.js'

export default {
  name: 'reto',
  desc: 'Un reto para jugar y grabar',
  category: 'Diversión',
  async run({ reply }) {
    await reply(`🎯 *RETO DEL DÍA*\n\n${azar(retos)}\n\n¡Súbelo y etiquétanos! 🍿`)
  }
}