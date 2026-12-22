// The rules a listing must meet. Used by the build, by CI and by the issue-to-listing script,
// and mirrored for other tools in schema/app.schema.json.
import { CATEGORIES, PLATFORMS } from './config.js'

export const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/
const PEAR = /^pear:\/\/[A-Za-z0-9][A-Za-z0-9._\-/]*$/
const MODULE = /^(@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/
const HANDLE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const KEYS = ['name', 'tagline', 'description', 'author', 'category', 'platforms', 'pear', 'get', 'source', 'website', 'video', 'license', 'built_with', 'maintainers', 'added', 'claimed']

// The one video a listing may carry is a YouTube link. Returns the video's id, or null for anything else.
// Only the id ever reaches a page, so nothing else in the link can.
const YOUTUBE = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com']
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/
export function videoId (v) {
  if (typeof v !== 'string' || v.length > 200) return null
  let u
  try { u = new URL(v) } catch { return null }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null
  let id = null
  if (u.hostname === 'youtu.be') id = u.pathname.slice(1)
  else if (YOUTUBE.includes(u.hostname)) {
    const m = /^\/(?:embed|shorts|live)\/([^/]+)\/?$/.exec(u.pathname)
    id = m ? m[1] : u.pathname === '/watch' ? u.searchParams.get('v') : null
  }
  // YouTube's own words for a playlist and a channel's live stream are 11 characters too. They are not videos.
  if (id === 'videoseries' || id === 'live_stream' || (u.pathname.startsWith('/embed/') && (u.searchParams.has('list') || u.searchParams.has('channel')))) return null
  return id && VIDEO_ID.test(id) ? id : null
}

const isText = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.length <= max
const oneLine = (v) => !/[\r\n]/.test(v)

export function isHttps (v) {
  if (typeof v !== 'string' || v.length > 300) return false
  try { const u = new URL(v); return u.protocol === 'https:' && u.hostname.includes('.') && !u.username && !u.password } catch { return false }
}

// Returns a list of plain-language problems. An empty list means the listing is valid.
export function validate (app, slug) {
  const e = []
  if (!SLUG.test(slug)) e.push(`Folder name "${slug}" must be lower-case letters, digits and hyphens, 40 characters at most.`)
  if (!app || typeof app !== 'object' || Array.isArray(app)) return [...e, 'app.yml must be a list of fields.']
  for (const k of Object.keys(app)) if (!KEYS.includes(k)) e.push(`Unknown field "${k}".`)

  if (!isText(app.name, 1, 40) || !oneLine(app.name)) e.push('"name" is required: one line, 40 characters at most.')
  if (!isText(app.tagline, 10, 120) || !oneLine(app.tagline)) e.push('"tagline" is required: one line of 10 to 120 characters.')
  if (app.description !== undefined && !isText(app.description, 1, 1200)) e.push('"description" must be text of 1,200 characters at most.')
  if (app.author !== undefined && (!isText(app.author, 1, 60) || !oneLine(app.author))) e.push('"author" must be one line, 60 characters at most.')
  if (!Object.hasOwn(CATEGORIES, app.category)) e.push(`"category" must be one of: ${Object.keys(CATEGORIES).join(', ')}.`)

  const platforms = app.platforms
  if (!Array.isArray(platforms) || !platforms.length || platforms.some((p) => !Object.hasOwn(PLATFORMS, p)) || new Set(platforms).size !== platforms.length) {
    e.push(`"platforms" needs at least one of: ${Object.keys(PLATFORMS).join(', ')}.`)
  }

  if (app.pear !== undefined && !(typeof app.pear === 'string' && app.pear.length <= 200 && PEAR.test(app.pear))) e.push('"pear" must be a pear:// link.')
  if (app.get !== undefined) {
    if (!Array.isArray(app.get) || !app.get.length || app.get.length > 6) e.push('"get" must be a list of one to six links.')
    else {
      for (const g of app.get) {
        if (!g || typeof g !== 'object' || !isText(g.label, 1, 30) || !oneLine(g.label) || !isHttps(g.url) || Object.keys(g).some((k) => k !== 'label' && k !== 'url')) {
          e.push('Each "get" entry needs a "label" of 30 characters at most and an https "url".')
          break
        }
      }
    }
  }
  if (app.pear === undefined && app.get === undefined) e.push('Give at least one way to get the app: a "pear" link or a "get" link.')
  for (const k of ['source', 'website']) if (app[k] !== undefined && !isHttps(app[k])) e.push(`"${k}" must be an https link.`)
  if (app.video !== undefined && !videoId(app.video)) e.push('"video" must be a link to one YouTube video, like https://www.youtube.com/watch?v=… or https://youtu.be/….')
  if (app.license !== undefined && (!isText(app.license, 1, 40) || !oneLine(app.license))) e.push('"license" must be one line, 40 characters at most.')

  if (app.claimed !== undefined && app.claimed !== false) e.push('"claimed" may only be false. Remove the line once the author maintains the listing.')
  const claimed = app.claimed !== false

  const built = app.built_with
  if (built !== undefined && (!Array.isArray(built) || built.length > 20 || built.some((m) => typeof m !== 'string' || m.length > 80 || !MODULE.test(m)) || new Set(built).size !== built.length)) {
    e.push('"built_with" must be a list of up to 20 module names, as they are written on npm.')
  } else if (claimed && !(built && built.length)) {
    e.push('"built_with" is required: name at least one Pear, Bare or Hypercore-stack module the app uses.')
  }

  const m = app.maintainers
  if (m !== undefined && (!Array.isArray(m) || !m.length || m.length > 5 || m.some((h) => typeof h !== 'string' || !HANDLE.test(h)))) {
    e.push('"maintainers" must be a list of one to five GitHub user names, without the @.')
  } else if (claimed && !m) {
    e.push('"maintainers" is required: the GitHub user names of the people who look after this listing.')
  }

  if (!(typeof app.added === 'string' && DATE.test(app.added) && !Number.isNaN(Date.parse(app.added)))) e.push('"added" is required, as a quoted date like "2026-12-21".')
  return e
}

// Problems that only show when the listings are looked at together.
export function duplicates (apps) {
  const e = []
  const seen = new Map()
  for (const a of apps) {
    for (const [kind, value] of [['name', String(a.name || '').trim().toLowerCase()], ['pear link', a.pear]]) {
      if (!value) continue
      const key = `${kind}:${value}`
      if (seen.has(key)) e.push(`${a.slug} and ${seen.get(key)} have the same ${kind}.`)
      else seen.set(key, a.slug)
    }
  }
  return e
}
