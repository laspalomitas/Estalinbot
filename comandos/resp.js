import { trivias } from '../lib/datos.js'

// Comando interno: recibe la respuesta de los botones de .trivia. No sale en el menú.
export default {
  name: 'resp',
  hidden: true,
  async run({ args, reply }) {
    const t = trivias[parseInt(args[0])]
    const n = parseInt(args[1])
    if (!t || Number.isNaN(n)) return
    await reply(
      n === t.ok
        ? `✅ ¡Correcto! Eres todo un crack 🏆\n\nRespuesta: *${t.o[t.ok]}*`
        : `❌ Casi... La respuesta era *${t.o[t.ok]}*. ¡Inténtalo de nuevo con .trivia!`
    )
  }
}