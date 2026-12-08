const respuestas = [
  'Sí, sin dudarlo ✅',
  'Todo apunta a que sí 👍',
  'Pinta bien 😎',
  'Pregunta de nuevo más tarde 🤔',
  'Mejor no te lo digo ahora 🤐',
  'No cuentes con eso 👎',
  'Mi bola dice que no ❌',
  'Ni de casualidad 😂'
]

export default {
  name: 'bola',
  alias: ['8ball'],
  desc: 'Hazle una pregunta a la bola mágica',
  category: 'Juegos',
  async run({ text, reply }) {
    if (!text) return reply('🔮 Hazme una pregunta. Ejemplo: .bola ¿ganamos la próxima partida?')
    await reply(`🔮 *${text}*\n\n${respuestas[Math.floor(Math.random() * respuestas.length)]}`)
  }
}