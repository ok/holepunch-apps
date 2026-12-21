// Turns the body of a "Submit an app" issue into a listing. Everything in the issue is untrusted text:
// it is only ever parsed into fields, checked by lib/validate.js and written out as YAML.
import yaml from 'js-yaml'
import { CATEGORIES, PLATFORMS } from './config.js'

const LABELS = {
  'App name': 'name',
  'One-line description': 'tagline',
  'Pear link': 'pear',
  'Download, store or source link': 'get',
  Category: 'category',
  Platforms: 'platforms',
  'Built with': 'built_with',
  'Source repository': 'source',
  License: 'license',
  'Longer description': 'description',
  Icon: 'icon',
  Screenshots: 'screenshots'
}

const HOSTS = [['apps.apple.com', 'App Store'], ['play.google.com', 'Google Play'], ['apps.microsoft.com', 'Microsoft Store'], ['zapstore.dev', 'Zapstore'], ['npmjs.com', 'npm'], ['github.com', 'GitHub'], ['snapcraft.io', 'Snap Store'], ['flathub.org', 'Flathub']]
const ATTACHMENT = /https:\/\/(?:github\.com\/user-attachments\/assets\/[0-9a-f-]{36}|user-images\.githubusercontent\.com\/[A-Za-z0-9/_.-]+)/g

export function fields (body) {
  const out = {}
  const parts = String(body || '').replace(/\r\n/g, '\n').split(/^### +(.+?) *$/m)
  for (let i = 1; i < parts.length; i += 2) {
    const key = LABELS[parts[i]]
    const value = (parts[i + 1] || '').trim()
    if (key && value && value !== '_No response_' && value !== 'None') out[key] = value
  }
  return out
}

export const slugify = (name) => String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '')
const list = (v) => String(v || '').replace(/[[\]]/g, '').split(/[,\n]/).map((x) => x.trim().replace(/^`|`$/g, '')).filter(Boolean)

export function getLabel (url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    return (HOSTS.find(([h]) => host === h || host.endsWith(`.${h}`)) || [null, 'Download'])[1]
  } catch { return 'Download' }
}

export function toListing (body, { author, date }) {
  const f = fields(body)
  const app = {}
  if (f.name) app.name = f.name
  if (f.tagline) app.tagline = f.tagline
  if (f.description) app.description = f.description
  const category = Object.keys(CATEGORIES).find((id) => id === String(f.category).toLowerCase() || CATEGORIES[id] === f.category)
  app.category = category || f.category
  app.platforms = [...new Set(list(f.platforms).map((p) => p.toLowerCase()).map((p) => Object.keys(PLATFORMS).find((id) => id === p) || p))]
  if (f.pear) app.pear = f.pear
  if (f.get) app.get = [{ label: getLabel(f.get), url: f.get }]
  if (f.source) app.source = f.source
  if (f.license) app.license = f.license
  app.built_with = [...new Set(list(f.built_with))]
  app.maintainers = [author]
  app.added = date
  return {
    slug: slugify(f.name),
    app,
    icon: (String(f.icon || '').match(ATTACHMENT) || []).slice(0, 1),
    screenshots: [...new Set(String(f.screenshots || '').match(ATTACHMENT) || [])].slice(0, 4)
  }
}

export const toYaml = (app) => yaml.dump(app, { schema: yaml.JSON_SCHEMA, lineWidth: -1, quotingType: '"', flowLevel: -1 })

// PNG, JPEG or WebP, judged by the first bytes and never by the name or the server's say-so.
export function imageType (buf) {
  if (buf.length > 8 && buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return 'png'
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp'
  return null
}
