const opciones = { piedra: '🪨', papel: '📄', tijera: '✂️' }

export default {
  name: 'ppt',
  alias: ['piedrapapel'],
  desc: 'Piedra, papel o tijera contra el bot',
  category: 'Juegos',
  async run({ args, reply }) {
    const tuya = (args[0] || '').toLowerCase().replace('tijeras', 'tijera')
    if (!opciones[tuya]) return reply('✋ Elige una opción. Ejemplo: .ppt piedra (o papel, o tijera)')

    const nombres = Object.keys(opciones)
    const bot = nombres[Math.floor(Math.random() * nombres.length)]
    const gana = { piedra: 'tijera', papel: 'piedra', tijera: 'papel' }

    const resultado = tuya === bot ? '🤝 ¡Empate!' : gana[tuya] === bot ? '🏆 ¡Ganaste!' : '😈 ¡Gané yo!'
    await reply(`${opciones[tuya]} Tú: *${tuya}*\n${opciones[bot]} Yo: *${bot}*\n\n${resultado}`)
  }
}