// Utilidades para crear stickers con sonido (ffmpeg + protocolo de WhatsApp).
// Basado en las ideas de YuiBot-MD de AmilcarGit (licencia MIT): https://github.com/AmilcarGit/YuiBot-MD
import { execFile } from 'node:child_process'
import { randomBytes, createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import * as ns from '@yui-bails/yui-bails'

const L = { ...(ns.default || {}), ...ns }
const LADO = 512
const MAX_WEBP = 950 * 1024 // peso máximo que admite WhatsApp para un sticker animado

// ───────────────────────── ffmpeg ─────────────────────────
let binFfmpeg
async function rutaFfmpeg() {
  if (binFfmpeg) return binFfmpeg
  if (process.env.FFMPEG_PATH) return (binFfmpeg = process.env.FFMPEG_PATH)
  try {
    const m = await import('ffmpeg-static')
    if (m.default) return (binFfmpeg = m.default)
  } catch {}
  return (binFfmpeg = 'ffmpeg')
}

export async function hayFfmpeg() {
  const bin = await rutaFfmpeg()
  return new Promise((r) => execFile(bin, ['-version'], { timeout: 8000 }, (e) => r(!e)))
}

async function correr(args, timeout = 90000) {
  const bin = await rutaFfmpeg()
  return new Promise((ok, mal) => {
    execFile(bin, ['-y', '-hide_banner', '-loglevel', 'error', '-threads', '2', ...args], { timeout, maxBuffer: 1 << 22 }, (error, _o, stderr) => {
      if (!error) return ok()
      if (error.code === 'ENOENT') return mal(new Error('Falta ffmpeg en el servidor.'))
      const linea = String(stderr).split('\n').map((x) => x.trim()).filter(Boolean).slice(-2).join(' › ')
      mal(Object.assign(new Error(`ffmpeg: ${linea.slice(0, 200) || error.message}`), { stderr: String(stderr) }))
    })
  })
}

async function conTemporal(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'palomitas-'))
  try {
    return await fn(dir)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

/** Duración en segundos leyendo lo que ffmpeg imprime del archivo; null si no se sabe. */
export async function duracion(buffer) {
  return conTemporal(async (dir) => {
    const f = path.join(dir, 'entrada')
    fs.writeFileSync(f, buffer)
    const bin = await rutaFfmpeg()
    const texto = await new Promise((r) => execFile(bin, ['-hide_banner', '-i', f], { timeout: 15000 }, (_e, _o, se) => r(String(se))))
    const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(texto)
    return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null
  })
}

// ───────────────────────── Audio → Opus ─────────────────────────
export async function aOpus(buffer, segundos, { desde = 0, kbps = 48 } = {}) {
  return conTemporal(async (dir) => {
    const origen = path.join(dir, 'entrada')
    const salida = path.join(dir, 'audio.ogg')
    fs.writeFileSync(origen, buffer)
    try {
      await correr([
        ...(desde > 0 ? ['-ss', String(desde)] : []), '-i', origen, '-vn',
        // Volumen alto sin distorsión: se normaliza y un limitador corta los picos
        '-af', 'loudnorm=I=-9:TP=-1:LRA=7,alimiter=limit=0.96',
        '-t', String(segundos), '-ar', '48000', '-ac', '1',
        '-c:a', 'libopus', '-b:a', `${kbps}k`, '-vbr', 'on', salida
      ])
    } catch (e) {
      if (/does not contain any stream|matches no streams|Stream map|no audio/i.test(`${e.stderr} ${e.message}`)) throw new Error('No encontré audio en ese archivo.')
      throw e
    }
    const datos = fs.readFileSync(salida)
    if (!datos.length) throw new Error('No encontré audio en ese archivo.')
    return datos
  })
}

// ───────────────────────── Imagen animada (WebP 512×512) ─────────────────────────
const PALETAS = [
  { fondo: '0x2a1030', a: '0xff69b4', b: '0xc9a4ff' },
  { fondo: '0x061a2b', a: '0x00e5ff', b: '0x7c4dff' },
  { fondo: '0x2b1206', a: '0xffb300', b: '0xff5252' },
  { fondo: '0x0b2210', a: '0x7dffb0', b: '0x00bfa5' }
]
// (fps, calidad): se prueba de mejor a peor hasta que el sticker quepa en el peso de WhatsApp
const ESCALERA = [[15, 60], [12, 48], [10, 38], [8, 28], [6, 18]]

/**
 * Video → sticker animado cuadrado. Audio → animación de ondas con los colores según el audio.
 * Si no cabe en el peso de WhatsApp, baja la calidad y, si hace falta, lo acorta. Devuelve { webp, segundos }.
 */
export async function aWebp(buffer, { segundos, desde = 0, onda = false, completo = false }) {
  return conTemporal(async (dir) => {
    const origen = path.join(dir, 'entrada')
    const salida = path.join(dir, 'salida.webp')
    fs.writeFileSync(origen, buffer)
    const paleta = PALETAS[createHash('md5').update(buffer).digest().readUInt32BE(0) % PALETAS.length]
    const ajuste = completo
      ? `scale=${LADO}:${LADO}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${LADO}:${LADO}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`
      : `scale=${LADO}:${LADO}:force_original_aspect_ratio=increase:flags=lanczos,crop=${LADO}:${LADO}`
    const inicio = Date.now()

    const intentar = async (largo, fps, q) => {
      const base = [...(desde > 0 ? ['-ss', String(desde)] : []), '-i', origen, '-t', String(largo)]
      const comun = ['-an', '-c:v', 'libwebp', '-loop', '0', '-q:v', String(q), '-compression_level', '4', salida]
      const args = onda
        ? [...base, '-filter_complex',
          `[0:a]showwaves=s=${LADO}x${LADO}:mode=cline:rate=${fps}:colors=${paleta.a}|${paleta.b},colorkey=0x000000:0.12:0.1[k];color=c=${paleta.fondo}:s=${LADO}x${LADO}:r=${fps}[bg];[bg][k]overlay=shortest=1,format=rgba`,
          ...comun]
        : [...base, '-vf', `fps=${fps},${ajuste},format=rgba`, ...comun]
      await correr(args)
      return fs.readFileSync(salida)
    }

    for (const factor of [1, 0.75, 0.55, 0.4]) {
      const largo = Math.max(2, Math.floor(segundos * factor * 10) / 10)
      for (const [fps, q] of ESCALERA) {
        if (Date.now() - inicio > 100000) throw new Error('El sticker tardó demasiado. Prueba con un video más corto.')
        const d = await intentar(largo, fps, q)
        if (d.length <= MAX_WEBP) return { webp: d, segundos: largo }
      }
    }
    throw new Error('El sticker quedó demasiado pesado. Prueba con algo más corto o más simple.')
  })
}

// ───────────────────────── Nombre del paquete dentro del WebP (EXIF) ─────────────────────────
const cortar = (t, n) => Array.from(String(t)).slice(0, n).join('')

function exif(pack, autor, emojis) {
  const json = Buffer.from(JSON.stringify({
    'sticker-pack-id': randomBytes(16).toString('hex'),
    'sticker-pack-name': cortar(pack, 160),
    'sticker-pack-publisher': cortar(autor, 64),
    emojis
  }), 'utf8')
  const cab = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
  cab.writeUInt32LE(json.length, 14)
  return Buffer.concat([cab, json])
}

const trozo = (tipo, datos) => {
  const cab = Buffer.alloc(8)
  cab.write(tipo, 0, 'ascii')
  cab.writeUInt32LE(datos.length, 4)
  return Buffer.concat([cab, datos, datos.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)])
}

export function conMetadatos(webp, pack, autor, emojis = ['🎶']) {
  if (webp.toString('ascii', 0, 4) !== 'RIFF' || webp.toString('ascii', 8, 12) !== 'WEBP') throw new Error('No es un WebP')
  const trozos = []
  let pos = 12
  while (pos + 8 <= webp.length) {
    const tipo = webp.toString('ascii', pos, pos + 4)
    const largo = webp.readUInt32LE(pos + 4)
    if (tipo !== 'EXIF') trozos.push({ tipo, datos: webp.subarray(pos + 8, pos + 8 + largo) })
    pos += 8 + largo + (largo % 2)
  }
  if (trozos[0]?.tipo !== 'VP8X') throw new Error('WebP sin cabecera extendida')
  trozos[0].datos = Buffer.from(trozos[0].datos)
  trozos[0].datos[0] |= 0x08 // marca que el archivo lleva EXIF
  const cuerpo = Buffer.concat([Buffer.from('WEBP'), ...trozos.map((t) => trozo(t.tipo, t.datos)), trozo('EXIF', exif(pack, autor, emojis))])
  const cab = Buffer.alloc(8)
  cab.write('RIFF', 0, 'ascii')
  cab.writeUInt32LE(cuerpo.length, 4)
  return Buffer.concat([cab, cuerpo])
}

// ───────────────────────── Encontrar y bajar el archivo del mensaje ─────────────────────────
const quitarEnvoltura = (c) => c?.ephemeralMessage?.message || c?.viewOnceMessage?.message || c?.viewOnceMessageV2?.message
  || c?.viewOnceMessageV2Extension?.message || c?.documentWithCaptionMessage?.message || c
const TIPOS = ['imageMessage', 'videoMessage', 'stickerMessage', 'audioMessage', 'documentMessage']

/** Devuelve { tipo, nodo, mensaje } con el archivo del mensaje o del mensaje al que se responde; null si no hay. */
export function buscarMedio(m, jid) {
  const propio = quitarEnvoltura(m.message)
  const candidatos = []
  if (propio) candidatos.push({ contenido: propio, clave: m.key })
  const info = Object.values(propio || {}).map((v) => v?.contextInfo).find(Boolean)
  const citado = quitarEnvoltura(info?.quotedMessage)
  if (citado) candidatos.push({ contenido: citado, clave: { remoteJid: jid, id: info.stanzaId, participant: info.participant, fromMe: false } })
  for (const { contenido, clave } of candidatos) {
    const tipo = TIPOS.find((t) => contenido[t])
    if (!tipo) continue
    if (tipo === 'documentMessage' && !/^(image|video|audio)\//.test(contenido.documentMessage.mimetype || '')) continue
    return { tipo, nodo: contenido[tipo], mensaje: { key: clave, message: contenido } }
  }
  return null
}

export async function descargar(sock, medio) {
  if (typeof L.downloadMediaMessage !== 'function') throw new Error('Esta versión de la librería no sabe descargar archivos.')
  const buffer = await L.downloadMediaMessage(medio.mensaje, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage })
  if (!buffer?.length) throw new Error('No pude descargar el archivo.')
  return buffer
}

// ───────────────────────── Sticker con sonido de WhatsApp ─────────────────────────
// Mensaje: audioStickerMessage (campo 134) → message (1) → stickerMessage (26) → audioMessage (26).
// Si la librería no trae esos campos, se agregan en memoria envolviendo los codificadores de protobuf (sin tocar node_modules).
const MARCA = Symbol.for('palomitas.audioSticker')
const TAG_AUDIO_EN_STICKER = (26 << 3) | 2
const TAG_SONIDO = (134 << 3) | 2
const TAG_MENSAJE = (1 << 3) | 2

function parcharProto(proto) {
  const M = proto?.Message
  const S = M?.StickerMessage
  const A = M?.AudioMessage
  if (typeof M?.encode !== 'function' || typeof S?.encode !== 'function' || typeof A?.encode !== 'function') {
    throw new Error('sin soporte: la librería no expone los codificadores de protobuf')
  }
  if (M[MARCA]) return
  const codificarSticker = S.encode.bind(S)
  S.encode = function (m, w) {
    const salida = codificarSticker(m, w)
    if (m && m.audioMessage) A.encode(m.audioMessage, salida.uint32(TAG_AUDIO_EN_STICKER).fork()).ldelim()
    return salida
  }
  const codificarMensaje = M.encode.bind(M)
  M.encode = function (m, w) {
    const salida = codificarMensaje(m, w)
    if (m && m.audioStickerMessage && m.audioStickerMessage.message) {
      salida.uint32(TAG_SONIDO).fork()
      salida.uint32(TAG_MENSAJE).fork()
      M.encode(m.audioStickerMessage.message, salida)
      salida.ldelim()
      salida.ldelim()
    }
    return salida
  }
  M[MARCA] = true
}

// Lector mínimo de protobuf, solo para comprobar que el audio sí quedó dentro de lo que se va a enviar
function campos(buf) {
  const lista = []
  let i = 0
  const varint = () => {
    let v = 0
    let s = 0
    for (;;) {
      const b = buf[i++]
      if (b === undefined) throw new Error('truncado')
      v += (b & 0x7f) * 2 ** s
      if (!(b & 0x80)) return v
      s += 7
    }
  }
  while (i < buf.length) {
    const clave = varint()
    const n = Math.floor(clave / 8)
    const tipo = clave & 7
    if (tipo === 0) lista.push({ n, valor: varint() })
    else if (tipo === 2) {
      const largo = varint()
      lista.push({ n, datos: buf.subarray(i, i + largo) })
      i += largo
    } else if (tipo === 1) i += 8
    else if (tipo === 5) i += 4
    else throw new Error('tipo no soportado')
  }
  return lista
}
const hijo = (buf, n) => campos(buf).find((c) => c.n === n && c.datos)?.datos

function contieneStickerSonido(bytes) {
  try {
    const envoltura = hijo(Buffer.from(bytes), 134)
    const mensaje = envoltura && hijo(envoltura, 1)
    const sticker = mensaje && hijo(mensaje, 26)
    const audio = sticker && hijo(sticker, 26)
    return Boolean(audio && audio.length > 0 && hijo(sticker, 1))
  } catch {
    return false
  }
}

/**
 * Envía el sticker con su audio. Si esta versión de WhatsApp o de la librería no lo admite,
 * manda el sticker y el audio por separado. Devuelve 'con-sonido' o 'separado'.
 */
export async function enviarStickerSonido(sock, jid, webp, ogg, segundos, opciones = {}) {
  try {
    const { prepareWAMessageMedia, proto } = L
    if (typeof prepareWAMessageMedia !== 'function' || !proto?.Message) throw new Error('sin soporte: la librería no exporta prepareWAMessageMedia o proto')
    parcharProto(proto)
    const subir = { upload: sock.waUploadToServer }
    const st = await prepareWAMessageMedia({ sticker: webp }, subir)
    const au = await prepareWAMessageMedia({ audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: false, seconds: Math.ceil(segundos) }, subir)
    const q = opciones.quoted
    const sticker = {
      ...st.stickerMessage,
      mimetype: 'image/webp',
      width: LADO,
      height: LADO,
      isAnimated: true,
      audioMessage: { ...au.audioMessage, ptt: false },
      ...(q?.key && q.message ? { contextInfo: { stanzaId: q.key.id, participant: q.key.participant || q.key.remoteJid, quotedMessage: q.message } } : {})
    }
    const mensaje = {
      messageContextInfo: { messageSecret: randomBytes(32) },
      audioStickerMessage: { message: { stickerMessage: sticker } }
    }
    if (!contieneStickerSonido(proto.Message.encode(mensaje).finish())) throw new Error('sin soporte: el protocolo descartó el audio del sticker')
    await sock.relayMessage(jid, mensaje, {})
    return 'con-sonido'
  } catch (error) {
    console.error(`sticker con sonido: ${error.message}`)
    await sock.sendMessage(jid, { sticker: webp }, opciones)
    await sock.sendMessage(jid, { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: false }, opciones)
    return 'separado'
  }
}