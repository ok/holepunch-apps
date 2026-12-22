// Opens a screenshot, or the listing's video, over the page instead of leaving it.
// Without this script a picture is a plain link to the image and the video a plain link to YouTube.
// Nothing is asked of YouTube until the visitor opens the video; then one frame is loaded from youtube-nocookie.com.

// The arrow buttons over the strip. Each press brings the first piece that is cut off, or out of sight, into full view.
const strip = document.querySelector('.strip .shots')
if (strip) {
  const [prev, next] = ['prev', 'next'].map((d) => strip.parentElement.querySelector(`[data-strip=${d}]`))
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const pieces = () => {
    const edge = strip.getBoundingClientRect().left - strip.scrollLeft
    return [...strip.children].map((a) => { const r = a.getBoundingClientRect(); return { left: r.left - edge, right: r.right - edge } })
  }
  const go = (left) => strip.scrollTo({ left, behavior: calm.matches ? 'auto' : 'smooth' })
  next.addEventListener('click', () => {
    const p = pieces().find((x) => x.left > strip.scrollLeft + 2 && x.right > strip.scrollLeft + strip.clientWidth + 2)
    go(p ? p.left : strip.scrollWidth)
  })
  prev.addEventListener('click', () => {
    const before = pieces().filter((x) => x.left < strip.scrollLeft - 2)
    const last = before.at(-1)
    // Go back as far as keeps that piece in full view, starting on a whole piece.
    if (last) go((before.find((x) => x.left >= last.right - strip.clientWidth - 2) || last).left)
  })
  function ends () {
    const focused = document.activeElement
    prev.hidden = next.hidden = false
    prev.disabled = strip.scrollLeft <= 2
    next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2
    // A button that disappears under a keyboard user hands over to the other one.
    if (focused === prev && prev.disabled) next.focus()
    if (focused === next && next.disabled) prev.focus()
  }
  strip.addEventListener('scroll', ends, { passive: true })
  new ResizeObserver(ends).observe(strip)
  ends()
}

const links = [...document.querySelectorAll('.shots a')]
const PLAYER = 'https://www.youtube-nocookie.com'
if (links.length && typeof HTMLDialogElement === 'function') {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n }
  const box = el('dialog', 'viewer')
  box.setAttribute('aria-label', 'Video and screenshots')
  const stage = el('div', 'viewer-stage')
  const bar = el('div', 'viewer-bar')
  const prev = el('button', 'btn', 'Previous')
  const count = el('span', 'small')
  const next = el('button', 'btn', 'Next')
  const close = el('button', 'btn', 'Close')
  for (const b of [prev, next, close]) b.type = 'button'
  count.setAttribute('aria-live', 'polite')
  bar.append(prev, count, next, close)
  box.append(stage, bar)
  document.body.append(box)

  for (const a of links) { const label = a.querySelector('[data-play-label]'); if (label) label.textContent = 'Play video' }

  function player (a) {
    const embed = new URL(a.dataset.embed)
    if (embed.origin !== PLAYER) return null
    embed.searchParams.set('autoplay', '1')
    embed.searchParams.set('rel', '0')
    const frame = el('iframe')
    frame.src = embed.href
    frame.title = a.dataset.title || 'Video'
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    frame.allowFullscreen = true
    // The site sends no referrer anywhere. YouTube refuses to play without knowing which site embeds it,
    // so this one frame tells it the site's address, and nothing more.
    frame.referrerPolicy = 'strict-origin'
    return frame
  }

  // One picture element for every screenshot. Changing its address keeps the last picture, and the buttons
  // below it, in place until the next one has arrived.
  const img = el('img')
  function picture (a) {
    const from = a.querySelector('img')
    img.src = a.href
    img.alt = from.alt
    img.width = from.width
    img.height = from.height
    return img
  }

  // What the video looks like when the visitor arrives at it with Previous or Next: our copy of its thumbnail and a play button.
  // Stepping through the pieces must never start YouTube; only pressing play does.
  function poster (a) {
    const button = el('button', 'viewer-play')
    button.type = 'button'
    const from = a.querySelector('img')
    if (from) { const p = el('img'); p.src = from.src; p.alt = ''; button.append(p) }
    button.append(el('span', 'play', 'Play video'))
    button.setAttribute('aria-label', `Play ${a.dataset.title || 'video'}`)
    button.addEventListener('click', () => show(at, true))
    return button
  }

  let at = 0
  // Replacing what is on stage also removes a playing video's frame, which stops it.
  function show (i, play) {
    at = (i + links.length) % links.length
    const a = links[at]
    const piece = a.dataset.embed ? ((play && player(a)) || poster(a)) : picture(a)
    if (stage.firstElementChild !== piece) stage.replaceChildren(piece)
    count.textContent = `${at + 1} of ${links.length}`
    prev.hidden = next.hidden = links.length < 2
  }

  links.forEach((a, i) => a.addEventListener('click', (e) => {
    // Leave a modified click alone, so "open in a new tab" still works.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    if (a.dataset.embed && new URL(a.dataset.embed).origin !== PLAYER) return
    e.preventDefault()
    // Pressing the video's own play button in the strip is the visitor's choice to watch it.
    show(i, Boolean(a.dataset.embed))
    box.showModal()
    close.focus()
  }))
  prev.addEventListener('click', () => show(at - 1))
  next.addEventListener('click', () => show(at + 1))
  close.addEventListener('click', () => box.close())
  // A click on the dark surround, outside the picture and the buttons, closes it.
  box.addEventListener('click', (e) => { if (e.target === box || e.target === stage) box.close() })
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1)
    if (e.key === 'ArrowRight') show(at + 1)
  })
  // Empty the stage so a video stops, and put the reader back on the piece they opened last.
  box.addEventListener('close', () => { stage.replaceChildren(); img.removeAttribute('src'); links[at].focus(); links[at].scrollIntoView({ block: 'nearest', inline: 'nearest' }) })
}
