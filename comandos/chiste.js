import { azar, chistes } from '../lib/datos.js'

export default {
  name: 'chiste',
  alias: ['joke'],
  desc: 'Un chiste de gamers',
  category: 'Diversión',
  async run({ reply }) {
    await reply(`😂 *CHISTE*\n\n${azar(chistes)}`)
  }
}