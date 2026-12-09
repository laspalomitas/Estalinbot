import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as ns from '@yui-bails/yui-bails'
import config from '../config.js'

const descargarMedio = ns.downloadMediaMessage || ns.default?.downloadMediaMessage

// Lo recuperado se manda al privado del owner (config.owner.number)
const DUENO = `${config.owner.number}@s.whatsapp.net`

const archivo = path.join(path.dirname(fileURLToPath(import.meta.url)), '../datos/antidelete.json')
const cache = new Map() // id del mensaje -> mensaje guardado (solo de grupos con antidelete activo)
const MAX = 500

const TIPOS = {
  imageMessage: 'image',
  videoMessage: 'video',
  audioMessage: 'audio',
  stickerMessage: 'sticker'
}

// Los grupos activados se guardan en disco: así sigue funcionando aunque el bot se reinicie
function cargar() {
  try {
    return new Set(JSON.parse(fs.readFileSync(archivo, 'utf8')))
  } catch {
    return new Set()
  }
}
function guardar() {
  fs.mkdirSync(path.dirname(archivo), { recursive: true })
  fs.writeFileSync(archivo, JSON.stringify([...activos]))
}
const activos = cargar()

// Mensajes con "desaparecen" o documento con texto; los de "ver una vez" NO se desenvuelven a propósito
const desenvolver = (c) => c?.ephemeralMessage?.message || c?.documentWithCaptionMessage?.message || c

// Número visible de quien aparece en la clave de un mensaje
const quien = (k) => '+' + String(k.participantPn || k.participantAlt || k.participant || k.remoteJid).split('@')[0].split(':')[0]

async function reenviar(sock, jid, original, claveBorrado) {
  let grupo = jid
  try {
    grupo = (await sock.groupMetadata(jid)).subject
  } catch {}

  const autor = quien(original.key)
  const borro = claveBorrado ? quien(claveBorrado) : autor
  const aviso =
    `🕵️ *Mensaje borrado*\n` +
    `💬 Grupo: ${grupo}\n` +
    `👤 De: ${autor}` +
    (borro !== autor ? `\n🗑️ Lo borró: ${borro}` : '')

  const contenido = desenvolver(original.message)
  if (!contenido) return

  const texto = contenido.conversation || contenido.extendedTextMessage?.text
  if (texto) return sock.sendMessage(DUENO, { text: `${aviso}\n\n📝 ${texto}` })

  const clave = Object.keys(contenido).find((k) => TIPOS[k])
  if (!clave) return
  const tipo = TIPOS[clave]

  try {
    const buffer = await descargarMedio({ key: original.key, message: contenido }, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage })
    await sock.sendMessage(DUENO, { text: aviso })
    const extra =
      tipo === 'audio' ? { mimetype: 'audio/mp4', ptt: Boolean(contenido.audioMessage?.ptt) }
        : tipo === 'image' || tipo === 'video' ? { caption: contenido[clave].caption || undefined }
          : {}
    await sock.sendMessage(DUENO, { [tipo]: buffer, ...extra })
  } catch (e) {
    console.error('antidelete:', e?.message)
    await sock.sendMessage(DUENO, { text: `${aviso}\n\n(No pude recuperar el archivo 😢)` })
  }
}

async function procesar(sock, msg) {
  if (!msg.message) return
  const jid = msg.key.remoteJid
  if (!activos.has(jid)) return

  // Mensaje eliminado (protocolMessage tipo 0 = REVOKE)
  const proto = msg.message.protocolMessage
  if (proto && (proto.type === 0 || proto.type === 'REVOKE')) {
    const original = cache.get(proto.key?.id)
    if (!original) return
    cache.delete(proto.key.id)
    await reenviar(sock, jid, original, msg.key)
    return
  }

  // Guardar mensaje normal
  if (msg.key.fromMe) return
  cache.set(msg.key.id, msg)
  if (cache.size > MAX) cache.delete(cache.keys().next().value)
}

const conectados = new WeakSet()
function iniciar(sock) {
  if (conectados.has(sock)) return
  conectados.add(sock)
  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      try {
        await procesar(sock, msg)
      } catch (e) {
        console.error('antidelete:', e?.message)
      }
    }
  })
}

async function esAdmin(sock, chat, sender) {
  try {
    const meta = await sock.groupMetadata(chat)
    const yo = meta.participants.find((p) => [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).includes(sender))
    return Boolean(yo?.admin)
  } catch {
    return false
  }
}

export default {
  name: 'antidelete',
  alias: ['antieliminar'],
  desc: 'Guarda para el owner los mensajes borrados: .antidelete on/off',
  category: 'Grupos',
  // El bot llama a init(sock) al conectarse, así el antidelete escucha desde el arranque
  init: iniciar,
  async run({ sock, chat, sender, isOwner, args, reply }) {
    if (!chat.endsWith('@g.us')) return reply('🚫 Este comando solo funciona en grupos.')

    iniciar(sock)

    const opcion = (args[0] || '').toLowerCase()
    if (opcion !== 'on' && opcion !== 'off') {
      return reply(`Uso: ${config.prefix}antidelete on / off\nEstado en este grupo: ${activos.has(chat) ? 'activado ✅' : 'desactivado ❌'}`)
    }
    if (!(isOwner || (await esAdmin(sock, chat, sender)))) return reply('🔒 Solo los admins del grupo (o el owner) pueden cambiar esto.')

    if (opcion === 'on') {
      activos.add(chat)
      guardar()
      return reply('🕵️ Antidelete activado en este grupo: los mensajes que se borren se guardan para el owner (lo anterior no se puede recuperar).')
    }
    activos.delete(chat)
    for (const [id, msg] of cache) if (msg.key.remoteJid === chat) cache.delete(id)
    guardar()
    return reply('😴 Antidelete desactivado.')
  }
}