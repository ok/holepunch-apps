import test from 'node:test'
import assert from 'node:assert/strict'
import { videoId, validate } from '../lib/validate.js'
import { toListing } from '../lib/issue.js'

const base = { name: 'X App', tagline: 'Does a useful thing for people.', category: 'tools', platforms: ['desktop'], pear: 'pear://abc', built_with: ['hyperswarm'], maintainers: ['someone'], added: '2026-12-22' }

test('a video is one YouTube link, in any of its usual forms', () => {
  for (const v of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com/watch?t=10&v=dQw4w9WgXcQ', 'https://m.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ?si=abc', 'https://www.youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'https://www.youtube.com/live/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ']) {
    assert.equal(videoId(v), 'dQw4w9WgXcQ', v)
  }
  assert.deepEqual(validate({ ...base, video: 'https://youtu.be/dQw4w9WgXcQ' }, 'x-app'), [])
})

test('anything else is refused, and only the id is ever taken from a link', () => {
  for (const v of ['http://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://vimeo.com/123456789', 'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ"><script>', 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'https://user@www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/playlist?list=PL123', 'https://www.youtube.com/embed/videoseries?list=PL123', 'https://www.youtube.com/embed/live_stream?channel=UC123', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?list=PL123', 'https://www.youtube.com/@channel', 'javascript:alert(1)', '', 42, ['https://youtu.be/dQw4w9WgXcQ']]) {
    assert.equal(videoId(v), null, String(v))
  }
  assert.match(validate({ ...base, video: 'https://vimeo.com/1' }, 'x-app')[0], /one YouTube video/)
})

test('the issue form carries the video into the listing', () => {
  const l = toListing('### App name\n\nX App\n\n### Video\n\nhttps://youtu.be/dQw4w9WgXcQ\n', { author: 'a', date: '2026-12-22' })
  assert.equal(l.app.video, 'https://youtu.be/dQw4w9WgXcQ')
})

test("a video's picture is the largest thumbnail YouTube has", async () => {
  const { videoPicture } = await import('../lib/video.js')
  const picture = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(picture)
  picture.write('IHDR', 12, 'latin1'); picture.writeUInt32BE(480, 16); picture.writeUInt32BE(360, 20)
  const asked = []
  const has = (name) => async (url) => { asked.push(url); return url.endsWith(name) ? new Response(picture) : new Response('no', { status: 404 }) }
  assert.deepEqual(await videoPicture('dQw4w9WgXcQ', has('/hqdefault.webp')), picture)
  assert.equal(asked[0], 'https://i.ytimg.com/vi_webp/dQw4w9WgXcQ/maxresdefault.webp')
  assert.equal(asked.length, 3)
  assert.equal(await videoPicture('dQw4w9WgXcQ', has('nothing')), null)
})
