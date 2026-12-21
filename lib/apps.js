// Reads every listing in apps/ and shapes it for the site.
import fs from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'
import { SITE, CATEGORIES, PLATFORMS, LIMITS } from './config.js'
import { validate, duplicates } from './validate.js'

const ROOT = path.resolve(import.meta.dirname, '..')
const ICONS = ['icon.png', 'icon.webp', 'icon.svg']
const SHOT = /^screenshot-[1-4]\.(png|jpg|webp)$/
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
      else if (SHOT.test(f)) { if (size > LIMITS.screenshot) problems.push(`${f} is larger than ${LIMITS.screenshot / 1024} KB.`) }
      else problems.push(`Unexpected file "${f}". Allowed: app.yml, icon.png, icon.webp, icon.svg, screenshot-1 to screenshot-4 as png, jpg or webp.`)
    }
    if (files.filter((f) => ICONS.includes(f)).length > 1) problems.push('Only one icon file, please.')
    errors.push(...problems.map((p) => `apps/${slug}: ${p}`))
    if (!problems.length) apps.push({ slug, ...app, icon: files.find((f) => ICONS.includes(f)) || null, screenshots: files.filter((f) => SHOT.test(f)).sort() })
  }
  errors.push(...duplicates(apps))
  return { apps, errors }
}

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
    shots: a.screenshots.map((f, i) => ({ url: `/apps/${a.slug}/${f}`, alt: `${a.name}, screenshot ${i + 1}` })),
    categoryLabel: CATEGORIES[a.category],
    platformLabels: a.platforms.map((p) => PLATFORMS[p]),
    platformText: a.platforms.map((p) => PLATFORMS[p]).join(' · '),
    paragraphs: (a.description || '').split(/\n\s*\n/).map((p) => p.trim().replace(/\s*\n\s*/g, ' ')).filter(Boolean),
    get: a.get || [],
    modules: (a.built_with || []).map((name) => ({ name, report: repos.has(name) ? `${SITE.report}/repo/${name}/` : null })),
    maintainers: a.maintainers || [],
    claimed: a.claimed !== false,
    addedLabel: label(a.added),
    editUrl: `https://github.com/${SITE.repo}/edit/${SITE.branch}/apps/${a.slug}/app.yml`,
    reportUrl: `https://github.com/${SITE.repo}/issues/new?title=${encodeURIComponent(`Problem with the listing for ${a.name}`)}`,
    search: [a.name, a.tagline, a.author, CATEGORIES[a.category], ...(a.built_with || [])].filter(Boolean).join(' ').toLowerCase()
  })).sort((x, y) => x.name.localeCompare(y.name, 'en', { sensitivity: 'base' }))

  const recent = [...apps].sort((x, y) => y.added.localeCompare(x.added) || x.name.localeCompare(y.name)).slice(0, 3)
  const categories = Object.entries(CATEGORIES).map(([id, name]) => ({ id, name, count: apps.filter((a) => a.category === id).length })).filter((c) => c.count)
  return { apps, recent, categories }
}
