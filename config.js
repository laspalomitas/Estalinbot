import 'dotenv/config'

export default {
  botName: 'Gamer estalin',
  prefix: process.env.PREFIX || '.',
  owner: { name: 'ASER Edgar', number: '51977244954' },
  authDir: process.env.AUTH_DIR || 'session',
  cooldownMs: 3000,
  // Imagen que acompaña al menú (enlace directo). Déjalo vacío para menú sin imagen.
  menuImage: 'https://files.catbox.moe/nviipn.jpg',
  // Enlaces para el comando canales. Cámbialos por los reales.
  links: {
    tiktok: 'https://www.tiktok.com/@laspalomitas',
    youtube: 'https://www.youtube.com/@laspalomitas'
  },
  // Zona horaria para el comando hora
  timezone: 'America/Lima'
}