import makeWASocket, { Browsers, DisconnectReason, useMultiFileAuthState } from '@yui-bails/yui-bails'
import qrcode from 'qrcode-terminal'
import readline from 'node:readline/promises'
import { rmSync } from 'node:fs'
import config from './config.js'
import { handle } from './handler.js'
import { list } from './lib/loader.js'

let retries = 0

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await rl.question(question)).trim()
  rl.close()
  return answer
}

async function chooseLink() {
  let method = (process.env.LINK_METHOD || '').toLowerCase()
  let number = (process.env.BOT_NUMBER || '').replace(/\D/g, '')
  if (!['qr', 'code'].includes(method)) {
    method = (await ask('Vincular con:\n  1) QR\n  2) Código de 8 dígitos\n> ')) === '2' ? 'code' : 'qr'
  }
  if (method === 'code' && !number) {
    number = (await ask('Número del WhatsApp a vincular (con código de país, solo dígitos): ')).replace(/\D/g, '')
  }
  return { method, number }
}

async function start(link = null) {
  const { state, saveCreds } = await useMultiFileAuthState(config.authDir)
  if (!state.creds.registered && !link) link = await chooseLink()

  const sock = makeWASocket({
    auth: state,
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false
  })
  let codeRequested = false

  sock.ev.on('creds.update', saveCreds)

  // Comandos que necesitan escuchar eventos desde el arranque (ej. antidelete) lo hacen con init(sock)
  for (const cmd of list) {
    try {
      cmd.init?.(sock)
    } catch (e) {
      console.error(`⚠️ init de ${cmd.name} falló: ${e.message}`)
    }
  }

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr && link) {
      if (link.method === 'qr') {
        qrcode.generate(qr, { small: true })
      } else if (!codeRequested) {
        codeRequested = true
        try {
          const code = await sock.requestPairingCode(link.number)
          console.log(`\nCódigo de vinculación: ${code.match(/.{1,4}/g).join('-')}`)
          console.log('WhatsApp > Dispositivos vinculados > Vincular con número de teléfono\n')
        } catch (e) {
          codeRequested = false
          console.error('No se pudo pedir el código:', e.message)
        }
      }
    }

    if (connection === 'open') {
      retries = 0
      console.log(`${config.botName} conectado`)
    }

    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode
      if (status === DisconnectReason.loggedOut) {
        console.log('Sesión cerrada desde el teléfono. Vuelve a vincular.')
        rmSync(config.authDir, { recursive: true, force: true })
        return start()
      }
      const wait = Math.min(30_000, 1000 * 2 ** retries++)
      console.log(`Conexión cerrada (${status ?? 'sin código'}). Reintentando en ${wait / 1000}s`)
      setTimeout(() => start(link), wait)
    }
  })

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return
    for (const m of messages) handle(sock, m)
  })
}

start()