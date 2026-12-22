// What an image is and how large, read from its own bytes. Images come from other people:
// the file name and the server's say-so are never trusted, and nothing here decodes pixels.
import { LIMITS } from './config.js'

// PNG, JPEG or WebP, judged by the first bytes.
export function imageType (buf) {
  if (buf.length > 8 && buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return 'png'
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp'
  return null
}

function jpegSize (buf) {
  let i = 2
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null
    const marker = buf[i + 1]
    if (marker === 0xff) { i++; continue }
    // Start-of-frame markers carry the size. C4, C8 and CC share the range but are something else.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) }
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue }
    i += 2 + buf.readUInt16BE(i + 2)
  }
  return null
}

function webpSize (buf) {
  if (buf.length < 30) return null
  const kind = buf.toString('latin1', 12, 16)
  if (kind === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff }
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { width: (b & 0x3fff) + 1, height: ((b >>> 14) & 0x3fff) + 1 } }
  if (kind === 'VP8X') return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 }
  return null
}

// { type, width, height }, or null when the bytes are not an image we accept.
export function imageInfo (buf) {
  const type = imageType(buf)
  let size = null
  try {
    if (type === 'png' && buf.length >= 24 && buf.toString('latin1', 12, 16) === 'IHDR') size = { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
    if (type === 'jpg') size = jpegSize(buf)
    if (type === 'webp') size = webpSize(buf)
  } catch { size = null }
  return size && size.width > 0 && size.height > 0 ? { type, ...size } : null
}

// Wider than tall is a desktop screenshot, taller than wide a phone one. The page lays them out differently.
export const shape = ({ width, height }) => width >= height ? 'wide' : 'tall'

// Plain-language problems with the bytes of an icon from a submission.
export function iconProblems (buf) {
  const info = imageInfo(buf)
  if (!info || info.type === 'jpg') return ['is not a PNG or WebP image. A link must lead to the picture itself, not to a page that shows it']
  const size = `is ${info.width} × ${info.height} px`
  if (info.width !== info.height) return [`${size}; it must be square`]
  if (info.width < LIMITS.iconMin) return [`${size}; it must be at least ${LIMITS.iconMin} px, and 512 px is best`]
  return []
}

// Plain-language problems with a screenshot's bytes. `ext` is the file's extension when it already has a name.
export function screenshotProblems (buf, ext) {
  const info = imageInfo(buf)
  if (!info) return ['is not a PNG, JPEG or WebP image']
  const problems = []
  if (ext && ext !== info.type) problems.push(`is named .${ext} but is a ${info.type.toUpperCase()} image; rename it to .${info.type}`)
  const short = Math.min(info.width, info.height)
  const long = Math.max(info.width, info.height)
  if (short < LIMITS.shotMin) problems.push(`is ${info.width} × ${info.height} px; the shorter side must be at least ${LIMITS.shotMin} px`)
  if (long > LIMITS.shotMax) problems.push(`is ${info.width} × ${info.height} px; the longer side must be at most ${LIMITS.shotMax} px`)
  if (long / short > LIMITS.shotRatio) problems.push(`is ${info.width} × ${info.height} px, which is too long and thin; use a normal desktop or phone screenshot`)
  return problems
}
