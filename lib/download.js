// Fetches a picture named in a submission. The address was written by a stranger, so every step is https to a
// named host, redirects included, and reading stops at the size limit whatever the server says about the length.
import { imageType } from './image.js'

const HOPS = 5

export function allowed (v) {
  let u
  try { u = new URL(v) } catch { return null }
  // A named host has a dot and does not end in a number (an IPv4 address does; IPv6 is in brackets).
  const named = /\.[a-z][a-z0-9-]*\.?$/i.test(u.hostname) && !/\.(localhost|local|internal)\.?$/i.test(u.hostname)
  return u.protocol === 'https:' && named && !u.username && !u.password && !u.port ? u : null
}

// Returns the bytes, or throws an Error whose message completes "The icon ...".
export async function download (address, limit, get = fetch) {
  const signal = AbortSignal.timeout(20000)
  try {
    let url = allowed(address)
    for (let hop = 0; url && hop <= HOPS; hop++) {
      const res = await get(url.href, { redirect: 'manual', signal })
      const next = res.status >= 300 && res.status < 400 && res.headers.get('location')
      if (next) { await res.body?.cancel(); url = allowed(new URL(next, url)); continue }
      if (!res.ok || !res.body) break
      const chunks = []
      let size = 0
      for await (const chunk of res.body) {
        size += chunk.length
        chunks.push(chunk)
        if (size <= limit) continue
        // A long web page is not "too large", it is the wrong thing. Its first bytes are enough for the caller to say so.
        if (!imageType(Buffer.concat(chunks))) break
        throw new RangeError(`is larger than ${limit / 1024} KB`)
      }
      return Buffer.concat(chunks)
    }
  } catch (err) {
    if (err instanceof RangeError) throw err
  }
  throw new Error('could not be downloaded')
}
