import fs from 'node:fs'
import path from 'node:path'

const OUT = '_site'
const IMAGE = /^(icon|video|screenshot-\d)\.(png|jpg|webp|svg)$/
const escape = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ ui: 'ui', 'site/js': 'js', 'site/icons': 'icons', 'schema/app.schema.json': 'schema/app.json' })
  // Listing images sit next to their app.yml and are served from the app's own folder.
  eleventyConfig.on('eleventy.after', () => {
    for (const slug of fs.readdirSync('apps')) {
      for (const f of fs.readdirSync(path.join('apps', slug)).filter((f) => IMAGE.test(f))) {
        fs.mkdirSync(path.join(OUT, 'apps', slug), { recursive: true })
        fs.copyFileSync(path.join('apps', slug, f), path.join(OUT, 'apps', slug, f))
      }
    }
  })
  eleventyConfig.addWatchTarget('apps/')
  // Listings are written by other people: escape first, then allow `code` spans only.
  eleventyConfig.addFilter('inline', (s) => escape(s).replace(/`([^`]+)`/g, '<code>$1</code>'))
  return { dir: { input: 'site', output: OUT }, htmlTemplateEngine: 'njk', markdownTemplateEngine: 'njk' }
}
