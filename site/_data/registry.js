import { build } from '../../lib/apps.js'
import { SITE, CATEGORIES, PLATFORMS, LIMITS, deployedUrl } from '../../lib/config.js'
import { PROMPT } from '../../lib/prompt.js'

export default () => {
  const data = build()
  const day = (d) => `${d}T00:00:00Z`
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const pub = data.apps.map((a) => ({
    slug: a.slug, name: a.name, tagline: a.tagline, description: a.description, author: a.author, category: a.category, platforms: a.platforms,
    pear: a.pear, get: a.get, source: a.source, website: a.website, video: a.video && a.video.watch, license: a.license, built_with: a.built_with || [], maintainers: a.maintainers,
    added: a.added, claimed: a.claimed, url: SITE.url + a.path, icon: a.iconUrl && SITE.url + a.iconUrl,
    screenshots: a.shots.map((s) => ({ url: SITE.url + s.url, width: s.width, height: s.height }))
  }))
  const newest = [...data.apps].sort((x, y) => y.added.localeCompare(x.added) || x.name.localeCompare(y.name)).slice(0, 50)
  const feed = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>${esc(SITE.name)}: new listings</title>
<id>${SITE.url}/</id>
<link href="${SITE.url}/"/>
<link rel="self" href="${SITE.url}/feed.xml"/>
<updated>${day(newest[0]?.added || '2026-01-01')}</updated>
${newest.map((a) => `<entry>
<title>${esc(a.name)}</title>
<id>${SITE.url}${a.path}</id>
<link href="${SITE.url}${a.path}"/>
<updated>${day(a.added)}</updated>
<author><name>${esc(a.author || a.maintainers[0] || SITE.name)}</name></author>
<category term="${esc(a.category)}"/>
<summary>${esc(a.tagline)}</summary>
</entry>`).join('\n')}
</feed>
`
  return {
    ...data,
    site: SITE,
    deployed: deployedUrl(),
    prompt: PROMPT,
    card: { image: `${deployedUrl()}/icons/card.png`, width: 1200, height: 630, alt: `${SITE.name}: apps built on the Holepunch stack`, card: 'summary_large_image' },
    limits: { screenshots: LIMITS.screenshots, screenshotKb: LIMITS.screenshot / 1024, iconKb: LIMITS.icon / 1024 },
    categoryOptions: Object.entries(CATEGORIES).map(([id, name]) => ({ id, name })),
    platformOptions: Object.entries(PLATFORMS).map(([id, name]) => ({ id, name })),
    issueUrl: `https://github.com/${SITE.repo}/issues/new?template=submit-app.yml`,
    repoUrl: `https://github.com/${SITE.repo}`,
    files: [
      { path: '/apps.json', body: JSON.stringify({ site: SITE.url, count: pub.length, apps: pub }, null, 1) },
      { path: '/feed.xml', body: feed },
      { path: '/submit/prompt.txt', body: PROMPT }
    ]
  }
}
