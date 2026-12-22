// The submission form. Everything stays in the browser: the form only builds a link to a pre-filled GitHub issue.
const $ = (id) => document.getElementById(id)
const form = $('form')
const field = (name) => form.elements[name]
const platforms = () => [...form.querySelectorAll('input[name=platforms]')]
const list = (v) => v.replace(/[[\]]/g, '').split(',').map((x) => x.trim()).filter(Boolean)
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
const isPear = (v) => /^pear:\/\/[A-Za-z0-9][A-Za-z0-9._\-/]*$/.test(v)
// Same forms as videoId in lib/validate.js, which has the final say.
const isVideo = (v) => /^https:\/\/((www\.|m\.)?youtube\.com\/(watch\?(.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/|www\.youtube-nocookie\.com\/embed\/)[A-Za-z0-9_-]{11}/.test(v)
const isHttps = (v) => { try { return new URL(v).protocol === 'https:' } catch { return false } }
const chip = (el, tone, text) => { el.className = `chip chip-${tone}`; el.textContent = text }
const quote = (v) => JSON.stringify(v)

function update () {
  const v = Object.fromEntries(['name', 'author', 'tagline', 'description', 'pear', 'get', 'built_with', 'license', 'website', 'source', 'video', 'icon'].map((k) => [k, field(k).value.trim()]))
  const category = field('category').value
  const categoryLabel = category && field('category').selectedOptions[0].textContent
  const chosen = platforms().filter((p) => p.checked)
  const pearBad = v.pear !== '' && !isPear(v.pear)
  const getBad = v.get !== '' && !isHttps(v.get)
  const ok = (isPear(v.pear) || isHttps(v.get)) && !pearBad && !getBad

  $('left').textContent = String(120 - field('tagline').value.length)
  if (pearBad) chip($('link-state'), 'attention', 'The Pear link should start with pear://')
  else if (getBad) chip($('link-state'), 'attention', 'The other link should start with https://')
  else chip($('link-state'), ok ? 'info' : 'neutral', ok ? 'Looks right' : 'Needed')

  $('p-tile').textContent = (v.name.charAt(0) || '?').toUpperCase()
  $('p-name').textContent = v.name || 'Your app'
  $('p-author').textContent = v.author || 'you'
  $('p-tagline').textContent = v.tagline || 'One line about what it does'
  $('p-category').textContent = categoryLabel || 'No category yet'
  $('p-platforms').textContent = chosen.length ? chosen.map((p) => p.dataset.label).join(' · ') : 'No platform yet'
  $('p-path').textContent = `apps/${slugify(v.name) || 'your-app'}/app.yml`

  const lines = [`name: ${quote(v.name || 'Your app')}`, `tagline: ${quote(v.tagline || 'One line about what it does')}`, `category: ${category || '"one from the list"'}`, `platforms: [${chosen.map((p) => p.value).join(', ')}]`]
  if (v.description) lines.push(`description: ${quote(v.description)}`)
  if (v.author) lines.push(`author: ${quote(v.author)}`)
  if (isPear(v.pear)) lines.push(`pear: ${v.pear}`)
  if (isHttps(v.get)) lines.push('get:', '  - label: Download', `    url: ${v.get}`)
  if (isHttps(v.source)) lines.push(`source: ${v.source}`)
  if (isHttps(v.website)) lines.push(`website: ${v.website}`)
  if (isVideo(v.video)) lines.push(`video: ${v.video}`)
  if (v.license) lines.push(`license: ${quote(v.license)}`)
  lines.push(`built_with: [${list(v.built_with).join(', ')}]`, 'maintainers: [your-github-name]', 'added: "the day it is merged"')
  $('p-yaml').textContent = lines.join('\n')

  // Field ids of .github/ISSUE_TEMPLATE/submit-app.yml. GitHub fills a field from a query parameter of the same name.
  const link = $('continue')
  const url = new URL(link.href)
  const params = { title: v.name ? `Submit: ${v.name}` : '', name: v.name, author: v.author, tagline: v.tagline, description: v.description, pear: v.pear, get: v.get, category: categoryLabel, platforms: chosen.map((p) => p.dataset.label).join(', '), built_with: list(v.built_with).join(', '), source: v.source, website: v.website, license: v.license, video: v.video, icon: v.icon }
  for (const [k, value] of Object.entries(params)) value ? url.searchParams.set(k, value) : url.searchParams.delete(k)
  // GitHub answers a very long address with an error page. Only a long description in a non-Latin script gets there.
  const tooLong = url.href.length > 5000
  if (tooLong) url.searchParams.delete('description')
  $('too-long').hidden = !tooLong
  link.href = url.href
}

// Reads "key: value" lines from an agent's answer. A # starts a comment only after a space and outside quotes, as in YAML. Unknown lines are ignored; nothing is run or fetched.
function paste () {
  const text = $('paste').value
  let found = 0
  for (const line of text.split('\n')) {
    const m = /^\s*([a-z_]+)\s*:\s*("(?:[^"\\]|\\.)*"|'[^']*'|[^#\s].*?)?(?:\s+#.*)?\s*$/.exec(line)
    if (!m || !m[2]) continue
    const key = m[1]
    const value = m[2].replace(/^["']|["']$/g, '').replace(/\\(["\\])/g, '$1').replace(/\\n/g, '\n')
    if (['name', 'author', 'tagline', 'description', 'pear', 'get', 'license', 'website', 'source', 'video', 'icon'].includes(key)) { field(key).value = key === 'tagline' ? value.slice(0, 120) : value; found++ }
    else if (key === 'built_with') { field('built_with').value = list(value).join(', '); found++ }
    else if (key === 'category') {
      const option = [...field('category').options].find((o) => o.value && (o.value === value.toLowerCase() || o.textContent.toLowerCase() === value.toLowerCase()))
      if (option) { field('category').value = option.value; found++ }
    } else if (key === 'platforms') {
      const want = list(value).map((x) => x.toLowerCase())
      for (const p of platforms()) p.checked = want.includes(p.value)
      found++
    }
  }
  if (!text.trim()) chip($('paste-state'), 'neutral', 'Waiting')
  else if (found) chip($('paste-state'), 'info', `${found} field${found === 1 ? '' : 's'} filled in below`)
  else chip($('paste-state'), 'attention', 'No fields recognised')
  update()
}

form.addEventListener('input', update)
form.addEventListener('submit', (e) => e.preventDefault())
$('paste').addEventListener('input', paste)
$('builder').hidden = false
update()
