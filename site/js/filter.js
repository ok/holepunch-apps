// Search and category filter for the directory. Runs in the browser; nothing typed here is sent anywhere.
const box = document.querySelector('#filter')
const input = document.querySelector('#q')
const rows = [...document.querySelectorAll('#apps .row')]
const buttons = [...box.querySelectorAll('button[data-cat]')]
const count = document.querySelector('#count')
const none = document.querySelector('#none')
const recent = document.querySelector('#recent')
const params = new URLSearchParams(location.search)
let cat = buttons.some((b) => b.dataset.cat === params.get('category')) ? params.get('category') : ''

function show () {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
  let n = 0
  for (const row of rows) {
    const hit = (!cat || row.dataset.cat === cat) && words.every((w) => row.dataset.search.includes(w))
    row.hidden = !hit
    if (hit) n++
  }
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.cat === cat))
  const filtered = Boolean(cat || words.length)
  recent.hidden = filtered
  none.hidden = n > 0
  document.querySelector('#apps').hidden = n === 0
  count.textContent = filtered ? `${n} of ${rows.length} apps shown.` : `${rows.length} apps listed. Each row opens the app's page with where to get it, its source and what it is built with.`
}

for (const b of buttons) b.addEventListener('click', () => { cat = b.dataset.cat; show() })
input.addEventListener('input', show)
input.value = params.get('q') || ''
box.hidden = false
show()
