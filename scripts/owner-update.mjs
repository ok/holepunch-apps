// Exits 0 when every changed file belongs to a listing that names PR_AUTHOR as a maintainer on the base branch.
import fs from 'node:fs'
import { parse } from '../lib/apps.js'
import { SLUG } from '../lib/validate.js'

const author = String(process.env.PR_AUTHOR || '').toLowerCase()
const files = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean)
const slugs = new Set()
for (const f of files) {
  const m = /^apps\/([^/]+)\/[^/]+$/.exec(f)
  if (!m || !SLUG.test(m[1])) process.exit(1)
  slugs.add(m[1])
}
if (!author || !slugs.size) process.exit(1)
for (const slug of slugs) {
  try {
    const app = parse(fs.readFileSync(`apps/${slug}/app.yml`, 'utf8'))
    if (!(app.maintainers || []).some((h) => String(h).toLowerCase() === author)) process.exit(1)
  } catch { process.exit(1) }
}
