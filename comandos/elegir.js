export default {
  name: 'elegir',
  alias: ['pick'],
  desc: 'Elige entre opciones: .elegir a | b | c',
  category: 'Utilidad',
  async run({ text, reply }) {
    const opciones = text.split('|').map((o) => o.trim()).filter(Boolean)
    if (opciones.length < 2) return reply('🤔 Dame al menos dos opciones separadas por |\nEjemplo: .elegir pizza | hamburguesa | tacos')
    await reply(`🎯 Elijo: *${opciones[Math.floor(Math.random() * opciones.length)]}*`)
  }
}