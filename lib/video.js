// The picture behind a video's play button: the video's own thumbnail, fetched once from YouTube and kept beside
// the listing. Visitors get that copy, so a page still asks nothing of YouTube until they press play.
import { LIMITS } from './config.js'
import { download } from './download.js'
import { screenshotProblems } from './image.js'

// Best first. YouTube makes the large size only for some videos; the last one exists for every video.
const SIZES = [['vi_webp', 'maxresdefault.webp'], ['vi', 'maxresdefault.jpg'], ['vi_webp', 'hqdefault.webp'], ['vi', 'hqdefault.jpg']]

// Returns the picture's bytes, or null when YouTube has none. `id` comes from videoId in lib/validate.js.
export async function videoPicture (id, get) {
  for (const [kind, file] of SIZES) {
    try {
      const buf = await download(`https://i.ytimg.com/${kind}/${id}/${file}`, LIMITS.screenshot, get)
      if (!screenshotProblems(buf).length) return buf
    } catch {}
  }
  return null
}
