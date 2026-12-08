export default {
  name: 'dado',
  alias: ['dice'],
  desc: 'Tira un dado (opcional: .dado 20)',
  category: 'Juegos',
  async run({ args, reply }) {
    const caras = Math.min(Math.max(parseInt(args[0]) || 6, 2), 1000)
    const n = Math.floor(Math.random() * caras) + 1
    await reply(`🎲 Dado de ${caras} caras: *${n}*`)
  }
}