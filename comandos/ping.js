export default {
  name: 'ping',
  desc: 'Ver la velocidad del bot',
  category: 'General',
  async run({ m, reply }) {
    const ms = Date.now() - Number(m.messageTimestamp) * 1000
    await reply(`🏓 Pong! ${Math.max(ms, 0)} ms`)
  }
}