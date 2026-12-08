export default {
  name: 'say',
  desc: 'Repite un texto',
  category: 'Owner',
  alias: ['decir'],
  owner: true,
  async run({ text, reply }) {
    await reply(text || 'Escribe un texto después del comando.')
  }
}