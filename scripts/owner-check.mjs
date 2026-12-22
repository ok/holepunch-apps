// For the reviewer: says whether a pull request's author is named as a maintainer of every listing it touches.
// Usage: npm run owner-check -- <pull request number>. Needs the gh CLI, and a checkout of main, whose
// listings are the ones read. It is a hint. It approves nothing.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { parse } from '../lib/apps.js'
import { SLUG } from '../lib/validate.js'
import { SITE } from '../lib/config.js'

// Says why the author is not the owner of everything changed, or returns null when they are.
export function notOwner (author, files, root = path.resolve(import.meta.dirname, '..')) {
  const who = String(author || '').toLowerCase()
  if (!who) return 'The pull request has no author.'
  if (!files.length) return 'The pull request changes no files.'
  const slugs = new Set()
  for (const f of files) {
    const m = /^apps\/([^/]+)\/[^/]+$/.exec(f)
    if (!m || !SLUG.test(m[1])) return `It changes ${f}, which is not part of a listing.`
    slugs.add(m[1])
  }
  for (const slug of slugs) {
    let app
    try { app = parse(fs.readFileSync(path.join(root, 'apps', slug, 'app.yml'), 'utf8')) } catch { return `apps/${slug} is not a listing on this checkout (a new app, perhaps).` }
    if (!(app.maintainers || []).some((h) => String(h).toLowerCase() === who)) return `${author} is not named in the maintainers of apps/${slug}.`
  }
  return null
}

if (import.meta.filename === process.argv[1]) {
  const number = process.argv[2]
  if (!/^\d+$/.test(number || '')) { console.error('Usage: npm run owner-check -- <pull request number>'); process.exit(2) }
  const pr = JSON.parse(execFileSync('gh', ['pr', 'view', number, '--repo', SITE.repo, '--json', 'author,files'], { encoding: 'utf8' }))
  const why = notOwner(pr.author?.login, (pr.files || []).map((f) => f.path))
  console.log(why ? `Not an owner update. ${why}` : `Owner update: ${pr.author.login} is a maintainer of every listing this pull request changes.`)
  process.exit(why ? 1 : 0)
}
