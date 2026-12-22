import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { notOwner } from '../scripts/owner-check.mjs'

test('an owner update is a change by a maintainer, to their own listings only', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'owner-'))
  fs.mkdirSync(path.join(root, 'apps/mine'), { recursive: true })
  fs.mkdirSync(path.join(root, 'apps/seed'), { recursive: true })
  fs.writeFileSync(path.join(root, 'apps/mine/app.yml'), 'name: Mine\nmaintainers: [Someone]\n')
  fs.writeFileSync(path.join(root, 'apps/seed/app.yml'), 'name: Seed\nclaimed: false\n')
  assert.equal(notOwner('someone', ['apps/mine/app.yml', 'apps/mine/icon.png'], root), null)
  assert.match(notOwner('other', ['apps/mine/app.yml'], root), /not named in the maintainers/)
  assert.match(notOwner('someone', ['apps/seed/app.yml'], root), /not named in the maintainers/)
  assert.match(notOwner('someone', ['apps/mine/app.yml', 'lib/validate.js'], root), /not part of a listing/)
  assert.match(notOwner('someone', ['apps/new-app/app.yml'], root), /not a listing on this checkout/)
  assert.match(notOwner('someone', ['apps/../x/app.yml'], root), /not part of a listing/)
  assert.match(notOwner('', ['apps/mine/app.yml'], root), /no author/)
  fs.rmSync(root, { recursive: true, force: true })
})
