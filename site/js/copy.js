// Copy buttons: <button data-copy="id"> copies the text of the element with that id.
for (const btn of document.querySelectorAll('button[data-copy]')) {
  if (!navigator.clipboard) continue
  btn.hidden = false
  const label = btn.querySelector('[data-copy-label]') || btn
  const idle = label.textContent
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById(btn.dataset.copy).textContent.trim())
      label.textContent = 'Copied'
    } catch { label.textContent = 'Copy failed' }
    setTimeout(() => { label.textContent = idle }, 2000)
  })
}
