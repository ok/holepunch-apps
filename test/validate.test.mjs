import test from 'node:test'
import assert from 'node:assert/strict'
import { validate, duplicates } from '../lib/validate.js'
import { read } from '../lib/apps.js'

const good = () => ({ name: 'Example', tagline: 'Does one useful thing for people.', category: 'tools', platforms: ['desktop'], pear: 'pear://example', built_with: ['hyperswarm'], maintainers: ['someone'], added: '2026-12-21' })

test('a complete listing is valid', () => assert.deepEqual(validate(good(), 'example'), []))
test('every listing in apps/ is valid', () => assert.deepEqual(read().errors, []))

test('a get link can stand in for a pear link, but one of them is needed', () => {
  const a = good(); delete a.pear
  assert.equal(validate(a, 'example').length, 1)
  a.get = [{ label: 'Download', url: 'https://example.com/get' }]
  assert.deepEqual(validate(a, 'example'), [])
})

test('bad values are refused', () => {
  const cases = [
    ['name', ''], ['tagline', 'short'], ['tagline', 'two\nlines of text here'], ['category', 'nope'], ['platforms', []], ['platforms', ['amiga']],
    ['pear', 'https://example.com'], ['get', [{ label: 'x', url: 'http://example.com' }]], ['get', [{ label: 'x', url: 'javascript:alert(1)' }]],
    ['source', 'ftp://example.com'], ['built_with', []], ['built_with', ['<script>']], ['maintainers', ['@someone']], ['maintainers', []],
    ['added', '21 Dec'], ['claimed', true], ['surprise', 1]
  ]
  for (const [k, v] of cases) assert.notDeepEqual(validate({ ...good(), [k]: v }, 'example'), [], `${k}=${JSON.stringify(v)}`)
  assert.notDeepEqual(validate(good(), 'Bad Slug'), [])
  assert.notDeepEqual(validate(good(), '../etc'), [])
})

test('an unclaimed listing may leave out maintainers and built_with', () => {
  const a = { ...good(), claimed: false }; delete a.maintainers; delete a.built_with
  assert.deepEqual(validate(a, 'example'), [])
})

test('duplicates are found by name and by pear link', () => {
  const a = { slug: 'a', name: 'Same', pear: 'pear://x' }
  assert.equal(duplicates([a, { slug: 'b', name: 'same', pear: 'pear://y' }]).length, 1)
  assert.equal(duplicates([a, { slug: 'b', name: 'Other', pear: 'pear://x' }]).length, 1)
  assert.equal(duplicates([a, { slug: 'b', name: 'Other' }]).length, 0)
})
