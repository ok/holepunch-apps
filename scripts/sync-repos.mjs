// Refreshes data/holepunch-repos.json, the list of repository names that have a page on Holepunch Report.
// Usage: npm run sync-repos -- /path/to/holepunch-report/data/repos.json
import fs from 'node:fs'

const from = process.argv[2]
if (!from) { console.error('Give the path to holepunch-report/data/repos.json'); process.exit(1) }
const names = Object.keys(JSON.parse(fs.readFileSync(from, 'utf8'))).sort()
fs.writeFileSync(new URL('../data/holepunch-repos.json', import.meta.url), JSON.stringify(names))
console.log(`${names.length} repository names written.`)
