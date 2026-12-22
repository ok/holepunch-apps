import test from 'node:test'
import assert from 'node:assert/strict'
import { fields, toListing, toYaml, slugify, getLabel, imageType, iconLink } from '../lib/issue.js'
import { validate } from '../lib/validate.js'
import { parse } from '../lib/apps.js'

const body = `### App name

Orchard Notes

### One-line description

Shared notebooks that sync between your devices.

### Pear link

_No response_

### Download, store or source link

https://apps.apple.com/app/id1

### Category

Developer tools

### Platforms

Desktop, iOS

### Built with

hyperswarm, autobase, hyperswarm

### Source repository

_No response_

### Icon

![icon](https://github.com/user-attachments/assets/01234567-89ab-cdef-0123-456789abcdef) and https://evil.example/x.png

### Screenshots

_No response_
`

test('an issue body becomes a valid listing', () => {
  const l = toListing(body, { author: 'someone', date: '2026-12-21' })
  assert.equal(l.slug, 'orchard-notes')
  assert.deepEqual(validate(l.app, l.slug), [])
  assert.equal(l.app.category, 'developer-tools')
  assert.deepEqual(l.app.platforms, ['desktop', 'ios'])
  assert.deepEqual(l.app.built_with, ['hyperswarm', 'autobase'])
  assert.deepEqual(l.app.get, [{ label: 'App Store', url: 'https://apps.apple.com/app/id1' }])
  assert.equal(l.icon, 'https://github.com/user-attachments/assets/01234567-89ab-cdef-0123-456789abcdef')
  assert.deepEqual(parse(toYaml(l.app)), l.app)
})

test('hostile text stays text', () => {
  const l = toListing('### App name\n\n../../x: [1]\n### One-line description\n\n"} \n### Category\n\n__proto__', { author: 'a', date: '2026-12-21' })
  assert.equal(l.slug, 'x-1')
  assert.notDeepEqual(validate(l.app, l.slug), [])
  assert.equal(parse(toYaml(l.app)).name, '../../x: [1]')
})

test('helpers', () => {
  assert.equal(fields('### App name\n\n_No response_').name, undefined)
  assert.equal(slugify('  Pear Notes!! '), 'pear-notes')
  assert.equal(getLabel('https://github.com/a/b/releases'), 'GitHub')
  assert.equal(getLabel('https://notgithub.com/a'), 'Download')
  assert.equal(imageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])), 'png')
  assert.equal(imageType(Buffer.from('<svg onload=alert(1)>')), null)
})

test('an icon can be a link', () => {
  assert.equal(iconLink('https://example.com/icon.png'), 'https://example.com/icon.png')
  assert.equal(iconLink('![icon](https://example.com/icon.png?v=2)'), 'https://example.com/icon.png?v=2')
  assert.equal(iconLink('https://github.com/a/b/blob/main/img/icon.png'), 'https://github.com/a/b/raw/main/img/icon.png')
  const read = (icon) => toListing(`### Icon\n\n${icon}`, { author: 'a', date: '2026-12-21' })
  for (const bad of ['http://example.com/icon.png', 'icon.png', 'https://user:pw@example.com/i.png']) {
    assert.equal(read(bad).icon, null, bad)
    assert.equal(read(bad).iconUnread, true, bad)
  }
  assert.equal(read('_No response_').iconUnread, false)
})
