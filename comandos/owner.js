import config from '../config.js'

export default {
  name: 'owner',
  desc: 'Contacto del creador',
  category: 'General',
  alias: ['creador'],
  async run({ sock, chat, m }) {
    const { name, number } = config.owner
    const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nTEL;type=CELL;type=VOICE;waid=${number}:+${number}\nEND:VCARD`
    await sock.sendMessage(chat, { contacts: { displayName: name, contacts: [{ vcard }] } }, { quoted: m })
  }
}