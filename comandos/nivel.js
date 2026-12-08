// Nivel "gamer" del día: es de broma y cambia cada día para cada persona.

const rangos = [
  [90, '👑 Leyenda del lobby'],
  [75, '🔥 Crack del escuadrón'],
  [50, '😎 Jugador sólido'],
  [25, '🎒 Aprendiz con mochila'],
  [0, '🪨 Escondido detrás de la piedra']
]

function hash(texto) {
  let h = 0
  for (const c of texto) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

export default {
  name: 'nivel',
  desc: 'Tu nivel gamer del día (de broma)',
  category: 'Diversión',
  async run({ sender, reply }) {
    const hoy = new Date().toISOString().slice(0, 10)
    const puntos = hash(`${sender}${hoy}`) % 101
    const rango = rangos.find(([min]) => puntos >= min)[1]
    await reply(`🎮 *NIVEL GAMER DE HOY*\n\n⭐ ${puntos}/100\n${rango}\n\n(Mañana cambia, ¡vuelve a probar!)`)
  }
}