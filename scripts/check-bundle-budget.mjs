#!/usr/bin/env node
// Checks dist/assets/*.js against bundle-budget.json.
// Usage: npm run build && npm run check:bundle
import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'

const budget = JSON.parse(await readFile(new URL('../bundle-budget.json', import.meta.url), 'utf8'))
const maxTotalJsBytes = Number(budget.maxTotalJsBytes)
const toleranceBytes = Number(budget.toleranceBytes)
const limit = maxTotalJsBytes + toleranceBytes

if (!Number.isFinite(maxTotalJsBytes) || !Number.isFinite(toleranceBytes)) {
  console.error('bundle-budget.json must set numeric maxTotalJsBytes and toleranceBytes.')
  process.exit(1)
}

const assetsDir = join(process.cwd(), 'dist', 'assets')
let names
try {
  names = await readdir(assetsDir)
} catch {
  console.error(`Bundle budget check failed: ${assetsDir} is missing. Run npm run build first.`)
  process.exit(1)
}

const jsFiles = names.filter((name) => name.endsWith('.js')).sort()
if (jsFiles.length === 0) {
  console.error(`Bundle budget check failed: no .js files in ${assetsDir}.`)
  process.exit(1)
}

let total = 0
const rows = []
for (const name of jsFiles) {
  const size = (await stat(join(assetsDir, name))).size
  total += size
  rows.push(`  ${name}: ${size} bytes`)
}

console.log('JS bundle sizes:')
for (const row of rows) console.log(row)
console.log(`Total: ${total} bytes`)
console.log(`Budget: ${maxTotalJsBytes} bytes + ${toleranceBytes} bytes tolerance = ${limit} bytes`)

if (total > limit) {
  console.error(
    `Bundle budget exceeded: ${total} bytes is ${total - limit} bytes over the ${limit}-byte limit (budget ${maxTotalJsBytes} + tolerance ${toleranceBytes}).`,
  )
  process.exit(1)
}

console.log('Bundle budget check passed.')
