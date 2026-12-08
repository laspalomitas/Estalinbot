import config from '../config.js'

// El menú se arma solo con lo que haya en la carpeta /comandos.
// Para que un comando salga mejor presentado, agrégale en su archivo:
//   desc: 'qué hace'      category: 'Juegos'   (si no pones categoría usa "General", o "Owner" si es solo owner)

const categoriaDe = (c) => c.category || (c.owner ? 'Owner' : 'General')

export default {
  name: 'menu',
  alias: ['help', 'ayuda'],
  desc: 'Mostrar este menú',
  category: 'General',
  async run({ sock, chat, m, commands, reply }) {
    const p = config.prefix
    commands = commands.filter((c) => !c.hidden) // los comandos internos no salen en el menú

    // Agrupar comandos por categoría (General primero, Owner al final)
    const grupos = new Map()
    for (const c of commands) {
      const cat = categoriaDe(c)
      if (!grupos.has(cat)) grupos.set(cat, [])
      grupos.get(cat).push(c)
    }
    const orden = [...grupos.keys()].sort((a, b) => {
      const peso = (x) => (x === 'General' ? 0 : x === 'Owner' ? 2 : 1)
      return peso(a) - peso(b) || a.localeCompare(b)
    })

    const icono = (cat) => (cat === 'Owner' ? '🔒' : cat === 'General' ? '✨' : '🎯')
    const bloques = orden
      .map(
        (cat) =>
          `┃ ${icono(cat)} *${cat.toUpperCase()}*\n` +
          grupos
            .get(cat)
            .map((c) => `┃  ◈ ${p}${c.name}${c.desc ? ` — ${c.desc}` : ''}`)
            .join('\n')
      )
      .join('\n┣━━━━━━━━━━━━━━━━━━━\n')

    const caja =
      `╭━━━━━━━━━━━━━━━━━━━╮\n` +
      `┃  🎮 *${config.botName.toUpperCase()}*\n` +
      `┣━━━━━━━━━━━━━━━━━━━\n` +
      `┃ 📌 Prefijo: *${p}*\n` +
      `┃ 📂 Comandos: *${commands.length}*\n` +
      `┣━━━━━━━━━━━━━━━━━━━\n` +
      `${bloques}\n` +
      `╰━━━━━━━━━━━━━━━━━━━╯`

    // Desplegable con los comandos públicos, por categoría
    const sections = orden
      .filter((cat) => cat !== 'Owner')
      .map((cat) => ({
        title: cat,
        rows: grupos
          .get(cat)
          .filter((c) => !c.owner)
          .slice(0, 10)
          .map((c) => ({ title: `${p}${c.name}`, description: c.desc || 'Comando del bot', id: `${p}${c.name}` }))
      }))
      .filter((s) => s.rows.length)

    // WhatsApp acepta pocas filas en un desplegable: máximo 10 en total (la caja de arriba muestra todos)
    let cupo = 10
    for (const s of sections) {
      s.rows = s.rows.slice(0, Math.max(cupo, 0))
      cupo -= s.rows.length
    }
    const sectionsFinal = sections.filter((s) => s.rows.length)

    const buttons = []
    if (sectionsFinal.length) buttons.push({ text: '📂 Ver comandos', sections: sectionsFinal })
    if (commands.some((c) => c.name === 'ping')) buttons.push({ text: '🏓 Ping', id: `${p}ping` })
    if (commands.some((c) => c.name === 'owner')) buttons.push({ text: '👑 Owner', id: `${p}owner` })

    const base = { footer: `👑 Owner: ${config.owner.name}`, buttons }

    // 1) imagen + caja + botones  2) caja + botones  3) solo texto
    try {
      if (config.menuImage) {
        await sock.sendMessage(chat, { image: { url: config.menuImage }, caption: caja, ...base }, { quoted: m })
        return
      }
    } catch (e) {
      console.error('Menú con imagen falló:', e?.message)
    }
    try {
      await sock.sendMessage(chat, { text: caja, title: `🎮 ${config.botName}`, ...base }, { quoted: m })
    } catch (e) {
      console.error('Botones del menú fallaron:', e?.message)
      await reply(caja)
    }
  }
}