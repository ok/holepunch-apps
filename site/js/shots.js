// Opens a screenshot over the page instead of leaving it. Without this script each picture is a plain link to the image.
const links = [...document.querySelectorAll('.shots a')]
if (links.length && typeof HTMLDialogElement === 'function') {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n }
  const box = el('dialog', 'viewer')
  box.setAttribute('aria-label', 'Screenshot')
  const img = el('img')
  const bar = el('div', 'viewer-bar')
  const prev = el('button', 'btn', 'Previous')
  const count = el('span', 'small')
  const next = el('button', 'btn', 'Next')
  const close = el('button', 'btn', 'Close')
  for (const b of [prev, next, close]) b.type = 'button'
  count.setAttribute('aria-live', 'polite')
  bar.append(prev, count, next, close)
  box.append(img, bar)
  document.body.append(box)

  let at = 0
  function show (i) {
    at = (i + links.length) % links.length
    const from = links[at].querySelector('img')
    img.src = links[at].href
    img.alt = from.alt
    img.width = from.width
    img.height = from.height
    count.textContent = `${at + 1} of ${links.length}`
    prev.hidden = next.hidden = links.length < 2
  }

  links.forEach((a, i) => a.addEventListener('click', (e) => {
    // Leave a modified click alone, so "open in a new tab" still works.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    e.preventDefault()
    show(i)
    box.showModal()
    close.focus()
  }))
  prev.addEventListener('click', () => show(at - 1))
  next.addEventListener('click', () => show(at + 1))
  close.addEventListener('click', () => box.close())
  // A click on the dark surround, outside the picture and the buttons, closes it.
  box.addEventListener('click', (e) => { if (e.target === box) box.close() })
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1)
    if (e.key === 'ArrowRight') show(at + 1)
  })
  // Put the reader back on the picture they opened last.
  box.addEventListener('close', () => { links[at].focus(); links[at].scrollIntoView({ block: 'nearest', inline: 'nearest' }) })
}
