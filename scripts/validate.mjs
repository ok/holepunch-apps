// Checks every listing in apps/. Exits with 1 and a plain list of problems if any is not valid.
import { read } from '../lib/apps.js'

const { apps, errors } = read()
if (errors.length) {
  console.error(`${errors.length} problem${errors.length === 1 ? '' : 's'} found:\n`)
  for (const e of errors) console.error(`- ${e}`)
  process.exit(1)
}
console.log(`${apps.length} listings, all valid.`)
