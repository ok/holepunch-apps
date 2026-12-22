// Run by .github/workflows/submission.yml. Reads the issue from the environment, writes apps/<slug>/
// and a comment for the author. Prints "ok=true|false" and "slug=..." for the workflow.
import fs from 'node:fs'
import path from 'node:path'
import { toListing, toYaml } from '../lib/issue.js'
import { imageType, screenshotProblems } from '../lib/image.js'
import { validate, SLUG } from '../lib/validate.js'
import { read } from '../lib/apps.js'
import { SITE, LIMITS } from '../lib/config.js'

const { ISSUE_BODY = '', ISSUE_AUTHOR = '', GITHUB_OUTPUT, COMMENT_FILE = 'comment.md' } = process.env
const root = path.resolve(import.meta.dirname, '..')
const out = (k, v) => GITHUB_OUTPUT ? fs.appendFileSync(GITHUB_OUTPUT, `${k}=${v}\n`) : console.log(`${k}=${v}`)
const code = (s) => '`' + String(s).replace(/`/g, "'") + '`'

async function download (url, limit, shot) {
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error('could not be downloaded')
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > limit) throw new Error(`is larger than ${limit / 1024} KB`)
  const type = imageType(buf)
  if (!type) throw new Error('is not a PNG, JPEG or WebP image')
  if (shot) { const [problem] = screenshotProblems(buf); if (problem) throw new Error(problem) }
  return { buf, type }
}

const listing = toListing(ISSUE_BODY, { author: ISSUE_AUTHOR, date: new Date().toISOString().slice(0, 10) })
const { slug, app } = listing
const problems = validate(app, slug)
const folder = path.join(root, 'apps', slug)
let created = false
let shots = 0

if (SLUG.test(slug) && fs.existsSync(folder)) {
  problems.push(`An app is already listed as ${code(slug)}. To change it, use the "Edit this listing" link on its page.`)
}

if (!problems.length) {
  fs.mkdirSync(folder, { recursive: true })
  created = true
  fs.writeFileSync(path.join(folder, 'app.yml'), toYaml(app))
  const images = [[listing.icon[0], 'icon', LIMITS.icon], ...listing.screenshots.map((u, i) => [u, `screenshot-${i + 1}`, LIMITS.screenshot])]
  for (const [url, name, limit] of images) {
    if (!url) continue
    try {
      const { buf, type } = await download(url, limit, name !== 'icon')
      fs.writeFileSync(path.join(folder, `${name}.${type}`), buf)
      if (name !== 'icon') shots++
    } catch (err) { problems.push(`The ${name.replace('-', ' ')} ${err.message}.`) }
  }
  const { errors } = read()
  problems.push(...errors.filter((e) => !problems.includes(e)))
}

const ok = problems.length === 0
const lines = ok
  ? [`Thanks for submitting ${code(app.name)}. Every automatic check passed.`, '',
      'A pull request with your listing is linked below. It gets a preview of your page within a couple of minutes, and a maintainer reviews and merges it by hand.', '',
      shots
        ? `${shots === 1 ? 'One screenshot was' : `${shots} screenshots were`} added${listing.extraScreenshots ? `. Only the first ${LIMITS.screenshots} are used` : ''}.`
        : `No screenshots were attached. Pages with pictures get noticed: drag up to ${LIMITS.screenshots} into the Screenshots field of this issue, from a desktop or a phone.`, '',
      'To change something, edit this issue: the pull request updates itself.']
  : [`Thanks for submitting. ${problems.length === 1 ? 'One thing needs' : 'A few things need'} fixing before a pull request can be opened:`, '',
      ...problems.map((p) => `- ${p}`), '', `Edit this issue to fix ${problems.length === 1 ? 'it' : 'them'} and the checks run again. What each field means is explained at https://github.com/${SITE.repo}/blob/${SITE.branch}/CONTRIBUTING.md.`]
fs.writeFileSync(COMMENT_FILE, lines.join('\n') + '\n')
if (!ok && created) fs.rmSync(folder, { recursive: true, force: true })
out('ok', ok)
out('slug', SLUG.test(slug) ? slug : '')
out('name', ok ? app.name.replace(/[^\w .+-]/g, '') : '')
