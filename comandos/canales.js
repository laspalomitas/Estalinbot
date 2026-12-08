import config from '../config.js'

export default {
  name: 'canales',
  alias: ['redes', 'videos'],
  desc: 'Nuestros canales de TikTok y YouTube',
  category: 'Diversión',
  async run({ reply }) {
    const { tiktok, youtube } = config.links
    await reply(`📺 *NUESTROS CANALES*\n\nTikTok:\n${tiktok}\n\nYouTube:\n${youtube}\n\nSíguenos para no perderte ni un clip 🍿`)
  }
}