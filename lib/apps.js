// Reads every listing in apps/ and shapes it for the site.
import fs from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'
import { SITE, CATEGORIES, PLATFORMS, LIMITS, deployedUrl } from './config.js'
import { validate, duplicates, videoId } from './validate.js'
import { imageInfo, screenshotProblems, shape } from './image.js'

const ROOT = path.resolve(import.meta.dirname, '..')
const ICONS = ['icon.png', 'icon.webp', 'icon.svg']
const SHOT = new RegExp(`^screenshot-[1-${LIMITS.screenshots}]\\.(png|jpg|webp)$`)
const POSTER = /^video\.(png|jpg|webp)$/
const TONES = ['ink', 'accent', 'info']

// JSON_SCHEMA keeps dates as text and refuses YAML's more surprising types.
export const parse = (text) => yaml.load(text, { schema: yaml.JSON_SCHEMA })

export function read (dir = path.join(ROOT, 'apps')) {
  const apps = []
  const errors = []
  for (const slug of fs.readdirSync(dir).sort()) {
    const folder = path.join(dir, slug)
    if (!fs.statSync(folder).isDirectory()) { errors.push(`apps/${slug}: only folders belong in apps/.`); continue }
    const file = path.join(folder, 'app.yml')
    let app
    try { app = parse(fs.readFileSync(file, 'utf8')) } catch (err) { errors.push(`apps/${slug}/app.yml: cannot be read as YAML (${String(err.message).split('\n')[0]})`); continue }
    const problems = validate(app, slug)
    const files = fs.readdirSync(folder).filter((f) => f !== 'app.yml')
    for (const f of files) {
      const size = fs.statSync(path.join(folder, f)).size
      if (ICONS.includes(f)) { if (size > LIMITS.icon) problems.push(`${f} is larger than ${LIMITS.icon / 1024} KB.`) }
      else if (SHOT.test(f) || POSTER.test(f)) {
        if (size > LIMITS.screenshot) problems.push(`${f} is larger than ${LIMITS.screenshot / 1024} KB.`)
        else problems.push(...screenshotProblems(fs.readFileSync(path.join(folder, f)), path.extname(f).slice(1)).map((p) => `${f} ${p}.`))
      }
      else problems.push(`Unexpected file "${f}". Allowed: app.yml, icon.png, icon.webp, icon.svg, screenshot-1 to screenshot-${LIMITS.screenshots} and video as png, jpg or webp.`)
    }
    if (files.filter((f) => ICONS.includes(f)).length > 1) problems.push('Only one icon file, please.')
    const posters = files.filter((f) => POSTER.test(f))
    if (posters.length > 1) problems.push('Only one picture for the video, please.')
    if (posters.length && app?.video === undefined) problems.push(`${posters[0]} is the picture for a video, but the listing has no "video" link.`)
    const numbers = files.filter((f) => SHOT.test(f)).map((f) => f.slice(11, 12))
    if (new Set(numbers).size < numbers.length) problems.push('Two screenshots share a number. Give each its own, from 1 up.')
    errors.push(...problems.map((p) => `apps/${slug}: ${p}`))
    if (!problems.length) apps.push({ slug, ...app, icon: files.find((f) => ICONS.includes(f)) || null, poster: posters[0] || null, screenshots: files.filter((f) => SHOT.test(f)).sort() })
  }
  errors.push(...duplicates(apps))
  return { apps, errors }
}

// The listing's one video. `embed` is YouTube's address that sets no cookies until the video plays;
// the page loads it only when a visitor presses play. `poster` is our copy of the video's own
// thumbnail (lib/video.js), shown until then. Without one the page shows a plain panel, never a picture of something else.
function video (a) {
  const id = videoId(a.video)
  if (!id) return null
  return { id, watch: `https://www.youtube.com/watch?v=${id}`, embed: `https://www.youtube-nocookie.com/embed/${id}`, poster: a.poster ? `/apps/${a.slug}/${a.poster}` : null }
}

// Which icon a "get" link carries: a bag for an app store, a box for a package registry, GitHub's mark or brackets for source, else an arrow.
const STORES = ['apps.apple.com', 'play.google.com', 'apps.microsoft.com', 'zapstore.dev', 'snapcraft.io', 'flathub.org', 'f-droid.org']
function getIcon ({ label, url }) {
  const host = new URL(url).hostname.replace(/^www\./, '')
  if (STORES.includes(host)) return 'store'
  if (host === 'npmjs.com') return 'package'
  if (/^source\b/i.test(label)) return host === 'github.com' ? 'github' : 'code'
  return 'download'
}

// The picture a chat or social app shows when a page is shared. Taken from what the listing has, best first:
// a desktop screenshot fills a large preview; an icon makes a small square one; with neither, the site's own card is used.
// Phone screenshots are left out: a large preview is a wide frame and would cut them to a strip.
export function social (a, base = deployedUrl()) {
  const wide = a.shots.find((s) => s.shape === 'wide')
  if (wide) return { image: base + wide.url, width: wide.width, height: wide.height, alt: wide.alt, card: 'summary_large_image' }
  if (a.iconUrl && !a.iconUrl.endsWith('.svg')) return { image: base + a.iconUrl, alt: `${a.name} icon`, card: 'summary' }
  return null
}

// What a card shows above its text: the first screenshot if it is a desktop one, or up to three phone ones side by side.
const cover = (shots) => !shots.length ? null : shots[0].shape === 'wide' ? { shape: 'wide', shots: [shots[0]] } : { shape: 'tall', shots: shots.filter((s) => s.shape === 'tall').slice(0, 3) }
const tone = (slug) => TONES[[...slug].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length]
const label = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function build () {
  const { apps: raw, errors } = read()
  if (errors.length) throw new Error(`Listings are not valid:\n- ${errors.join('\n- ')}`)
  const repos = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/holepunch-repos.json'), 'utf8')))

  const apps = raw.map((a) => ({
    ...a,
    path: `/apps/${a.slug}/`,
    initial: a.name.trim().charAt(0).toUpperCase(),
    tone: tone(a.slug),
    iconUrl: a.icon ? `/apps/${a.slug}/${a.icon}` : null,
    shots: a.screenshots.map((f, i) => {
      const { width, height } = imageInfo(fs.readFileSync(path.join(ROOT, 'apps', a.slug, f)))
      return { url: `/apps/${a.slug}/${f}`, alt: `${a.name}, screenshot ${i + 1}`, width, height, shape: shape({ width, height }) }
    }),
    video: video(a),
    categoryLabel: CATEGORIES[a.category],
    platformLabels: a.platforms.map((p) => PLATFORMS[p]),
    platformText: a.platforms.map((p) => PLATFORMS[p]).join(' · '),
    paragraphs: (a.description || '').split(/\n\s*\n/).map((p) => p.trim().replace(/\s*\n\s*/g, ' ')).filter(Boolean),
    sourceIcon: a.source && new URL(a.source).hostname === 'github.com' ? 'github' : 'code',
    get: a.get || [],
    // For the templates only. `get` stays as the listing wrote it, because /apps.json publishes it.
    links: (a.get || []).map((g) => ({ ...g, icon: getIcon(g) })),
    modules: (a.built_with || []).map((name) => ({ name, report: repos.has(name) ? `${SITE.report}/repo/${name}/` : null })),
    maintainers: a.maintainers || [],
    claimed: a.claimed !== false,
    addedLabel: label(a.added),
    editUrl: `https://github.com/${SITE.repo}/edit/${SITE.branch}/apps/${a.slug}/app.yml`,
    reportUrl: `https://github.com/${SITE.repo}/issues/new?title=${encodeURIComponent(`Problem with the listing for ${a.name}`)}`,
    search: [a.name, a.tagline, a.author, CATEGORIES[a.category], ...(a.built_with || [])].filter(Boolean).join(' ').toLowerCase()
  })).map((a) => ({ ...a, cover: cover(a.shots), social: social(a) })).sort((x, y) => x.name.localeCompare(y.name, 'en', { sensitivity: 'base' }))

  // Listings with screenshots come first among those added on the same day, so the home page shows pictures when it can.
  const recent = [...apps].sort((x, y) => y.added.localeCompare(x.added) || !!y.cover - !!x.cover || x.name.localeCompare(y.name)).slice(0, 3)
  const categories = Object.entries(CATEGORIES).map(([id, name]) => ({ id, name, count: apps.filter((a) => a.category === id).length })).filter((c) => c.count)
  return { apps, recent, categories }
}
