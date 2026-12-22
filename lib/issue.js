// Turns the body of a "Submit an app" issue into a listing. Everything in the issue is untrusted text:
// it is only ever parsed into fields, checked by lib/validate.js and written out as YAML.
import yaml from 'js-yaml'
import { CATEGORIES, PLATFORMS, LIMITS } from './config.js'
import { isHttps } from './validate.js'
export { imageType } from './image.js'

const LABELS = {
  'App name': 'name',
  Author: 'author',
  'One-line description': 'tagline',
  'Pear link': 'pear',
  'Download, store or source link': 'get',
  Category: 'category',
  Platforms: 'platforms',
  'Built with': 'built_with',
  'Source repository': 'source',
  Website: 'website',
  License: 'license',
  Video: 'video',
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

// The icon is a picture attached to the issue or an https link to one. An attachment wins: the link may have been
// filled in by the site's form, and the author then chose to add a picture by hand.
export function iconLink (text) {
  const attached = String(text || '').match(ATTACHMENT)
  if (attached) return attached[0]
  const link = (String(text || '').match(/https:\/\/[^\s<>"'`()[\]]+/i) || [''])[0].replace(/[.,;]+$/, '')
  if (!isHttps(link)) return null
  // GitHub's address for a file is a page about it. The same address with "raw" is the file.
  const u = new URL(link)
  if (u.hostname === 'github.com') u.pathname = u.pathname.replace(/^(\/[^/]+\/[^/]+)\/blob\//, '$1/raw/')
  return u.href
}

export function toListing (body, { author, date }) {
  const f = fields(body)
  const app = {}
  if (f.name) app.name = f.name
  if (f.tagline) app.tagline = f.tagline
  if (f.description) app.description = f.description
  if (f.author) app.author = f.author
  const wanted = String(f.category).toLowerCase()
  const category = Object.keys(CATEGORIES).find((id) => id === wanted || CATEGORIES[id].toLowerCase() === wanted)
  app.category = category || f.category
  app.platforms = [...new Set(list(f.platforms).map((p) => p.toLowerCase()).map((p) => Object.keys(PLATFORMS).find((id) => id === p) || p))]
  if (f.pear) app.pear = f.pear
  if (f.get) app.get = [{ label: getLabel(f.get), url: f.get }]
  if (f.source) app.source = f.source
  if (f.website) app.website = f.website
  if (f.license) app.license = f.license
  if (f.video) app.video = f.video
  app.built_with = [...new Set(list(f.built_with))]
  app.maintainers = [author]
  app.added = date
  const shots = [...new Set(String(f.screenshots || '').match(ATTACHMENT) || [])]
  return {
    slug: slugify(f.name),
    app,
    icon: iconLink(f.icon),
    iconUnread: Boolean(f.icon) && !iconLink(f.icon),
    screenshots: shots.slice(0, LIMITS.screenshots),
    extraScreenshots: Math.max(0, shots.length - LIMITS.screenshots)
  }
}

export const toYaml = (app) => yaml.dump(app, { schema: yaml.JSON_SCHEMA, lineWidth: -1, quotingType: '"', flowLevel: -1 })
