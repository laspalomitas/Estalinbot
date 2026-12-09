import config from '../config.js';
import { azar, frasesRuleta } from '../lib/datos.js';

export default {
  name: 'ruleta',
  desc: 'Gira la ruleta y elige un jugador del grupo',
  category: 'Juegos',
  async run({ sock, m, chat, args, reply }) {
    try {
      if (!chat.endsWith('@g.us')) {
        return reply(`🎰 *La ruleta solo gira en grupos.*\nEjemplo: ${config.prefix}ruleta quién invita la pizza`);
      }

      const motivo = args.join(' ').trim().slice(0, 100);

      const meta = await sock.groupMetadata(chat);
      const botNum = sock.user?.id?.split(':')[0]?.split('@')[0];
      const jugadores = (meta.participants || []).filter(
        (p) => p.id && p.id.split('@')[0] !== botNum
      );

      if (jugadores.length === 0) {
        return reply('😅 No encontré jugadores en este grupo.');
      }

      const elegido = azar(jugadores);
      const tag = `@${elegido.id.split('@')[0]}`;
      const frase = azar(frasesRuleta).replace('{jugador}', tag);

      const texto =
        `🎰 *RULETA ESTALIN* 🎰\n` +
        (motivo ? `🎯 _${motivo}_\n\n` : '\n') +
        `${frase}`;

      await sock.sendMessage(
        chat,
        { text: texto, mentions: [elegido.id] },
        { quoted: m }
      );
    } catch (e) {
      console.error('[ruleta]', e);
      await reply('💥 La ruleta se atascó, intenta otra vez en un momento.');
    }
  },
};