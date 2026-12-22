import test from 'node:test'
import assert from 'node:assert/strict'
import { allowed, download } from '../lib/download.js'

const redirect = (to) => new Response(null, { status: 302, headers: { location: to } })

test('only https addresses with a named host are fetched', () => {
  for (const ok of ['https://example.com/i.png', 'https://raw.githubusercontent.com/a/b/main/i.png']) assert.ok(allowed(ok), ok)
  for (const bad of ['http://example.com/i.png', 'https://127.0.0.1/', 'https://0x7f.1/', 'https://[::1]/', 'https://localhost/', 'https://a.internal/', 'https://example.com:8443/', 'https://u:p@example.com/', 'file:///etc/passwd', '']) assert.equal(allowed(bad), null, bad)
})

test('redirects are followed, but not to an address that would be refused', async () => {
  const asked = []
  const via = (to) => async (url) => { asked.push(url); return url === 'https://example.com/a' ? redirect(to) : new Response('picture') }
  assert.equal(String(await download('https://example.com/a', 100, via('/b'))), 'picture')
  assert.deepEqual(asked.splice(0), ['https://example.com/a', 'https://example.com/b'])
  await assert.rejects(download('https://example.com/a', 100, via('http://169.254.169.254/')), /could not be downloaded/)
  assert.deepEqual(asked, ['https://example.com/a'])
  await assert.rejects(download('https://example.com/a', 100, async () => redirect('/a')), /could not be downloaded/)
})

test('reading stops at the size limit, and failures are plain words', async () => {
  let sent = 0
  const endless = (start) => new ReadableStream({ start (c) { c.enqueue(Buffer.from(start, 'latin1')) }, pull (c) { sent++; c.enqueue(new Uint8Array(1024)) } })
  await assert.rejects(download('https://example.com/a', 4096, async () => new Response(endless('\x89PNG\r\n\x1a\n'))), /is larger than 4 KB/)
  assert.ok((await download('https://example.com/a', 4096, async () => new Response(endless('<!doctype html>')))).length < 8192)
  assert.ok(sent < 20)
  await assert.rejects(download('https://example.com/a', 100, async () => new Response('no', { status: 404 })), /could not be downloaded/)
  await assert.rejects(download('https://example.com/a', 100, async () => { throw new TypeError('fetch failed') }), /could not be downloaded/)
})
