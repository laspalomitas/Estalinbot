export default {
  name: 'moneda',
  alias: ['coin'],
  desc: 'Cara o cruz',
  category: 'Juegos',
  async run({ reply }) {
    await reply(Math.random() < 0.5 ? '🪙 Salió *CARA*' : '🪙 Salió *CRUZ*')
  }
}