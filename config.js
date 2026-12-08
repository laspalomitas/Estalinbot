import 'dotenv/config'

export default {
  botName: 'Gamer estalin',
  prefix: process.env.PREFIX || '.',
  owner: { name: 'ASER Edgar', number: '51977244954' },
  authDir: process.env.AUTH_DIR || 'session',
  cooldownMs: 3000
}