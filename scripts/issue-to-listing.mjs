// Run by .github/workflows/submission.yml. Reads the issue from the environment, writes apps/<slug>/
// and a comment for the author. Prints "ok=true|false" and "slug=..." for the workflow.
import fs from 'node:fs'
import path from 'node:path'
import { toListing, toYaml } from '../lib/issue.js'
import { imageType, iconProblems, screenshotProblems } from '../lib/image.js'
import { download } from '../lib/download.js'
import { videoPicture } from '../lib/video.js'
import { validate, videoId, SLUG } from '../lib/validate.js'
import { read } from '../lib/apps.js'
import { SITE, LIMITS } from '../lib/config.js'

const { ISSUE_BODY = '', ISSUE_AUTHOR = '', GITHUB_OUTPUT, COMMENT_FILE = 'comment.md' } = process.env
const root = path.resolve(import.meta.dirname, '..')
const out = (k, v) => GITHUB_OUTPUT ? fs.appendFileSync(GITHUB_OUTPUT, `${k}=${v}\n`) : console.log(`${k}=${v}`)
const code = (s) => '`' + String(s).replace(/`/g, "'") + '`'

const listing = toListing(ISSUE_BODY, { author: ISSUE_AUTHOR, date: new Date().toISOString().slice(0, 10) })
const { slug, app } = listing
const problems = validate(app, slug)
const folder = path.join(root, 'apps', slug)
let created = false
let shots = 0
let poster = false

if (listing.iconUnread) problems.push('The Icon field has no picture and no https link in it. Add one, or leave the field empty.')

if (SLUG.test(slug) && fs.existsSync(folder)) {
  problems.push(`An app is already listed as ${code(slug)}. To change it, use the "Edit this listing" link on its page.`)
}

if (!problems.length) {
  fs.mkdirSync(folder, { recursive: true })
  created = true
  fs.writeFileSync(path.join(folder, 'app.yml'), toYaml(app))
  const images = [[listing.icon, 'icon', LIMITS.icon], ...listing.screenshots.map((u, i) => [u, `screenshot-${i + 1}`, LIMITS.screenshot])]
  for (const [url, name, limit] of images) {
    if (!url) continue
    try {
      const buf = await download(url, limit)
      const [problem] = name === 'icon' ? iconProblems(buf) : screenshotProblems(buf)
      if (problem) throw new Error(problem)
      fs.writeFileSync(path.join(folder, `${name}.${imageType(buf)}`), buf)
      if (name !== 'icon') shots++
    } catch (err) { problems.push(`The ${name.replace('-', ' ')} ${err.message}.`) }
  }
  // The picture is a nicety: the author can do nothing about YouTube not having one, so it never fails a submission.
  const picture = app.video && await videoPicture(videoId(app.video))
  if (picture) { fs.writeFileSync(path.join(folder, `video.${imageType(picture)}`), picture); poster = true }
  const { errors } = read()
  problems.push(...errors.filter((e) => !problems.includes(e)))
}

const ok = problems.length === 0
const lines = ok
  ? [`Thanks for submitting ${code(app.name)}. Every automatic check passed.`, '',
      'A pull request with your listing is linked below. It gets a preview of your page within a couple of minutes, and a maintainer reviews and merges it by hand.', '',
      listing.icon
        ? 'Your icon was added.'
        : "No icon was given, so your page shows the first letter of the app's name. To add one, put a link to it in the Icon field of this issue, or drag it in.", '',
      shots
        ? `${shots === 1 ? 'One screenshot was' : `${shots} screenshots were`} added${listing.extraScreenshots ? `. Only the first ${LIMITS.screenshots} are used` : ''}.`
        : `No screenshots were attached. Pages with pictures get noticed: drag up to ${LIMITS.screenshots} into the Screenshots field of this issue, from a desktop or a phone.`, '',
      ...(app.video ? [poster ? "Your video's thumbnail on YouTube is shown behind its play button." : 'No thumbnail could be fetched for your video, so its play button is shown on a plain panel.', ''] : []),
      'To change something, edit this issue: the pull request updates itself.']
  : [`Thanks for submitting. ${problems.length === 1 ? 'One thing needs' : 'A few things need'} fixing before a pull request can be opened:`, '',
      ...problems.map((p) => `- ${p}`), '', `Edit this issue to fix ${problems.length === 1 ? 'it' : 'them'} and the checks run again. What each field means is explained at https://github.com/${SITE.repo}/blob/${SITE.branch}/CONTRIBUTING.md.`]
fs.writeFileSync(COMMENT_FILE, lines.join('\n') + '\n')
if (!ok && created) fs.rmSync(folder, { recursive: true, force: true })
out('ok', ok)
out('slug', SLUG.test(slug) ? slug : '')
out('name', ok ? app.name.replace(/[^\w .+-]/g, '') : '')
