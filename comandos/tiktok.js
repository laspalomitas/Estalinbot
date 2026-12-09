import config from '../config.js'

export default {
  name: 'tiktok',
  alias: ['tt', 'tiktokdl'],
  desc: 'Descarga un video de TikTok: .tiktok enlace',
  category: 'Descargas',
  async run({ sock, m, chat, args, reply }) {
    const link = args[0]

    if (!link || !/tiktok\.com/i.test(link)) {
      return reply(`🎬 Pásame un enlace de TikTok, crack.\nEjemplo: ${config.prefix}tiktok https://www.tiktok.com/@user/video/123`)
    }

    await reply('⏳ Bajando tu video, aguanta un toque... 🎮')

    try {
      const res = await fetch('https://www.tikwm.com/api/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ url: link, hd: '1' }),
        signal: AbortSignal.timeout(25000)
      })
      const { data } = await res.json()
      const url = data?.hdplay || data?.play
      if (!url) throw new Error('sin datos')

      await sock.sendMessage(
        chat,
        { video: { url }, caption: `✅ *${data.title || 'TikTok'}*\n👤 @${data.author?.unique_id || 'desconocido'}` },
        { quoted: m }
      )
    } catch (e) {
      console.error('tiktok:', e?.message)
      await reply('❌ No pude bajar ese video. Revisa el enlace e intenta otra vez 😅')
    }
  }
}