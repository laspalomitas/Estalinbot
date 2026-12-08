export default {
  name: 'calcular',
  alias: ['calc'],
  desc: 'Calculadora: .calcular 12*(3+4)',
  category: 'Utilidad',
  async run({ text, reply }) {
    const expr = text.replace(/,/g, '.').replace(/x/gi, '*').replace(/\s+/g, '')
    // Solo números y operadores básicos: nada de código
    if (!expr || !/^[0-9+\-*/().%]+$/.test(expr)) {
      return reply('🧮 Escribe una operación. Ejemplo: .calcular 12*(3+4)')
    }
    try {
      const resultado = Function(`"use strict"; return (${expr})`)()
      if (!Number.isFinite(resultado)) return reply('❌ Esa operación no tiene resultado.')
      await reply(`🧮 ${expr} = *${Math.round(resultado * 1e8) / 1e8}*`)
    } catch {
      await reply('❌ No entendí la operación. Revisa los paréntesis.')
    }
  }
}