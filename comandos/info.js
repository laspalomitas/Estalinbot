import config from '../config.js'

function formatoTiempo(seg) {
  const d = Math.floor(seg / 86400)
  const h = Math.floor((seg % 86400) / 3600)
  const m = Math.floor((seg % 3600) / 60)
  return [d && `${d}d`, h && `${h}h`, `${m}m`].filter(Boolean).join(' ')
}

export default {
  name: 'info',
  alias: ['estado'],
  desc: 'Información y tiempo activo del bot',
  category: 'General',
  async run({ commands, reply }) {
    const visibles = commands.filter((c) => !c.hidden).length
    const ram = Math.round(process.memoryUsage().rss / 1024 / 1024)
    await reply(
      `🤖 *${config.botName}*\n\n` +
        `⏱️ Activo: ${formatoTiempo(process.uptime())}\n` +
        `📂 Comandos: ${visibles}\n` +
        `💾 RAM: ${ram} MB\n` +
        `👑 Owner: ${config.owner.name}`
    )
  }
}