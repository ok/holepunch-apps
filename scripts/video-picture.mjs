// Fetches the picture of a listing's video and saves it as apps/<slug>/video.*, replacing the one that is there.
// Usage: npm run video-picture -- <slug> [<slug> ...]. The Submission workflow does the same for a new listing.
import fs from 'node:fs'
import path from 'node:path'
import { parse } from '../lib/apps.js'
import { SLUG, videoId } from '../lib/validate.js'
import { imageType } from '../lib/image.js'
import { videoPicture } from '../lib/video.js'

const slugs = process.argv.slice(2)
if (!slugs.length || !slugs.every((s) => SLUG.test(s))) { console.error('Usage: npm run video-picture -- <slug> [<slug> ...]'); process.exit(2) }
for (const slug of slugs) {
  const folder = path.resolve(import.meta.dirname, '../apps', slug)
  const fail = (why) => { console.error(`${slug}: ${why}`); process.exitCode = 1 }
  let app
  try { app = parse(fs.readFileSync(path.join(folder, 'app.yml'), 'utf8')) } catch { fail('there is no listing that can be read.'); continue }
  const id = videoId(app?.video)
  if (!id) { fail('the listing has no video.'); continue }
  const buf = await videoPicture(id)
  if (!buf) { fail('no picture could be fetched from YouTube.'); continue }
  for (const f of fs.readdirSync(folder)) if (/^video\.(png|jpg|webp)$/.test(f)) fs.rmSync(path.join(folder, f))
  const file = `video.${imageType(buf)}`
  fs.writeFileSync(path.join(folder, file), buf)
  console.log(`${slug}: saved ${file}, ${Math.round(buf.length / 1024)} KB.`)
}
