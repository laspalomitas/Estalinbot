import config from '../config.js'

export default {
  name: 'hora',
  alias: ['time'],
  desc: 'Fecha y hora actual',
  category: 'Utilidad',
  async run({ reply }) {
    const ahora = new Date()
    const fecha = ahora.toLocaleDateString('es', { timeZone: config.timezone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const hora = ahora.toLocaleTimeString('es', { timeZone: config.timezone, hour: '2-digit', minute: '2-digit' })
    await reply(`🕒 *${hora}*\n📅 ${fecha}\n🌎 ${config.timezone}`)
  }
}