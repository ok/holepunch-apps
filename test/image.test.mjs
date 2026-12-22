import test from 'node:test'
import assert from 'node:assert/strict'
import { imageInfo, shape, screenshotProblems, iconProblems } from '../lib/image.js'
import { toListing } from '../lib/issue.js'
import { LIMITS } from '../lib/config.js'

// The smallest headers that carry a size. No pixels are needed: nothing here decodes them.
function png (w, h) {
  const b = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b)
  b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'latin1'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20)
  return b
}
function jpg (w, h) {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0x00, 0x00])
  const sof = Buffer.from([0xff, 0xc2, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof])
}
function webp (w, h) {
  const b = Buffer.alloc(30)
  b.write('RIFF', 0, 'latin1'); b.write('WEBP', 8, 'latin1'); b.write('VP8X', 12, 'latin1')
  b.writeUIntLE(w - 1, 24, 3); b.writeUIntLE(h - 1, 27, 3)
  return b
}

test('size is read from PNG, JPEG and WebP', () => {
  assert.deepEqual(imageInfo(png(1440, 900)), { type: 'png', width: 1440, height: 900 })
  assert.deepEqual(imageInfo(jpg(1170, 2532)), { type: 'jpg', width: 1170, height: 2532 })
  assert.deepEqual(imageInfo(webp(1280, 800)), { type: 'webp', width: 1280, height: 800 })
  assert.equal(imageInfo(Buffer.from('<svg onload=alert(1)>')), null)
  assert.equal(imageInfo(png(1440, 900).subarray(0, 12)), null)
  assert.equal(imageInfo(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0xff, 0xff])), null)
})

test('desktop and phone screenshots are both accepted, and told apart', () => {
  assert.deepEqual(screenshotProblems(png(1440, 900), 'png'), [])
  assert.deepEqual(screenshotProblems(jpg(1170, 2532), 'jpg'), [])
  assert.equal(shape({ width: 1440, height: 900 }), 'wide')
  assert.equal(shape({ width: 1170, height: 2532 }), 'tall')
})

test('a screenshot that would break the page is refused in plain words', () => {
  assert.match(screenshotProblems(png(200, 300), 'png')[0], /at least 320 px/)
  assert.match(screenshotProblems(png(5000, 3000), 'png')[0], /at most 3840 px/)
  assert.match(screenshotProblems(png(400, 3000), 'png')[0], /too long and thin/)
  assert.match(screenshotProblems(png(1440, 900), 'jpg')[0], /rename it to \.png/)
  assert.match(screenshotProblems(Buffer.from('not an image'), 'png')[0], /not a PNG, JPEG or WebP/)
})

test('an icon must be a square PNG or WebP of a usable size', () => {
  assert.deepEqual(iconProblems(png(512, 512)), [])
  assert.deepEqual(iconProblems(webp(512, 512)), [])
  assert.match(iconProblems(jpg(512, 512))[0], /not a PNG or WebP/)
  assert.match(iconProblems(Buffer.from('<!doctype html>'))[0], /not to a page/)
  assert.match(iconProblems(png(512, 300))[0], /must be square/)
  assert.match(iconProblems(png(32, 32))[0], /at least 128 px/)
})

test('an issue gives at most five screenshots, and only from GitHub attachments', () => {
  const id = (n) => `https://github.com/user-attachments/assets/0000000${n}-89ab-cdef-0123-456789abcdef`
  const body = `### App name\n\nX\n\n### Screenshots\n\n${[1, 2, 3, 4, 5, 6, 7].map((n) => `![s](${id(n)})`).join('\n')}\nhttps://evil.example/a.png\n${id(1)}`
  const l = toListing(body, { author: 'a', date: '2026-12-21' })
  assert.equal(LIMITS.screenshots, 5)
  assert.deepEqual(l.screenshots, [1, 2, 3, 4, 5].map(id))
  assert.equal(l.extraScreenshots, 2)
})

test('the picture for a shared link comes from what the listing has', async () => {
  const { social } = await import('../lib/apps.js')
  const wide = { url: '/apps/x/screenshot-2.png', width: 1440, height: 900, shape: 'wide', alt: 'X, screenshot 2' }
  const tall = { url: '/apps/x/screenshot-1.jpg', width: 600, height: 1304, shape: 'tall', alt: 'X, screenshot 1' }
  assert.deepEqual(social({ name: 'X', shots: [tall, wide], iconUrl: '/apps/x/icon.png' }), { image: 'https://hpa.zsapping.net/apps/x/screenshot-2.png', width: 1440, height: 900, alt: 'X, screenshot 2', card: 'summary_large_image' })
  assert.deepEqual(social({ name: 'X', shots: [tall], iconUrl: '/apps/x/icon.png' }), { image: 'https://hpa.zsapping.net/apps/x/icon.png', alt: 'X icon', card: 'summary' })
  assert.equal(social({ name: 'X', shots: [tall], iconUrl: '/apps/x/icon.svg' }), null)
  assert.equal(social({ name: 'X', shots: [], iconUrl: null }), null)
})

test('a shared link names its picture at the address the build is deployed at', async () => {
  const { deployedUrl } = await import('../lib/config.js')
  const { social } = await import('../lib/apps.js')
  assert.equal(deployedUrl({}), 'https://hpa.zsapping.net')
  assert.equal(deployedUrl({ CONTEXT: 'production', URL: 'https://example.netlify.app', DEPLOY_PRIME_URL: 'https://main--example.netlify.app' }), 'https://example.netlify.app')
  assert.equal(deployedUrl({ CONTEXT: 'deploy-preview', URL: 'https://example.netlify.app', DEPLOY_PRIME_URL: 'https://deploy-preview-9--example.netlify.app/' }), 'https://deploy-preview-9--example.netlify.app')
  for (const bad of ['http://example.netlify.app', 'javascript:alert(1)', 'https://user:pw@example.netlify.app', 'not a url', '']) assert.equal(deployedUrl({ CONTEXT: 'production', URL: bad }), 'https://hpa.zsapping.net', bad)
  const icon = social({ name: 'X', shots: [], iconUrl: '/apps/x/icon.png' }, 'https://deploy-preview-9--example.netlify.app')
  assert.equal(icon.image, 'https://deploy-preview-9--example.netlify.app/apps/x/icon.png')
})
