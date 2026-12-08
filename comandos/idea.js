import { azar, ideas } from '../lib/datos.js'

export default {
  name: 'idea',
  desc: 'Una idea de video para grabar',
  category: 'Diversión',
  async run({ reply }) {
    await reply(`💡 *IDEA DE VIDEO*\n\n${azar(ideas)}`)
  }
}