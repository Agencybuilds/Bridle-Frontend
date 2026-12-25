#!/usr/bin/env node
/**
 * Generates TypeScript types in `src/api/generated.ts` from a Bridle Backend
 * OpenAPI JSON schema (file path or HTTP(S) URL).
 *
 * Usage:
 *   node scripts/generate-api-types.mjs [--input <path-or-url>] [--output <path>] [--check]
 *
 * Defaults:
 *   --input  openapi/bridle-backend.openapi.json
 *   --output src/api/generated.ts
 *
 * Pass `--check` in CI to fail with exit code 1 if `src/api/generated.ts` has
 * drifted from the OpenAPI schema.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)))
const DEFAULT_INPUT = resolve(ROOT_DIR, 'openapi/bridle-backend.openapi.json')
const DEFAULT_OUTPUT = resolve(ROOT_DIR, 'src/api/generated.ts')

const MONEY_FIELD_NAMES = new Set([
  'amount',
  'total_spent',
  'cap',
  'remaining',
  'approved_amount',
  'daily_cap',
  'per_call_max',
  'spent_today',
  'remaining_today',
])

function formatLiteral(value) {
  return typeof value === 'string' ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : String(value)
}

function refName(ref) {
  const parts = String(ref).split('/')
  return parts[parts.length - 1]
}

function schemaToTs(schema) {
  if (!schema || typeof schema !== 'object') return 'unknown'
  if (schema.$ref) return refName(schema.$ref)

  if (Array.isArray(schema.enum)) {
    return schema.enum.map(formatLiteral).join(' | ')
  }

  if (Array.isArray(schema.anyOf)) {
    return schema.anyOf.map(schemaToTs).join(' | ')
  }

  if (Array.isArray(schema.oneOf)) {
    return schema.oneOf.map(schemaToTs).join(' | ')
  }

  if (schema.type === 'null') return 'null'
  if (schema.type === 'string') return 'string'
  if (schema.type === 'boolean') return 'boolean'
  if (schema.type === 'integer' || schema.type === 'number') return 'number'

  if (schema.type === 'array') {
    const itemType = schemaToTs(schema.items)
    const needsParens = itemType.includes(' | ')
    return needsParens ? `(${itemType})[]` : `${itemType}[]`
  }

  if (schema.type === 'object' || schema.properties) {
    const required = new Set(Array.isArray(schema.required) ? schema.required : [])
    const entries = Object.entries(schema.properties ?? {})
    if (entries.length === 0) return 'Record<string, unknown>'
    const lines = entries.map(([key, prop]) => {
      const opt = required.has(key) ? '' : '?'
      return `${key}${opt}: ${schemaToTs(prop)}`
    })
    return `{ ${lines.join('; ')} }`
  }

  return 'unknown'
}

function isMoneyProperty(name, prop) {
  return Boolean(prop?.['x-bridle-money']) || MONEY_FIELD_NAMES.has(name)
}

function formatPropertyDoc(name, prop) {
  const description = typeof prop?.description === 'string' ? prop.description.trim() : ''
  const money = isMoneyProperty(name, prop)
  if (!description && !money) return null
  if (description) {
    if (money && !description.includes('decimal.js')) {
      return `  /** ${description} (Money field: handle with decimal.js only.) */`
    }
    return `  /** ${description} */`
  }
  return '  /** Smallest-unit money field: handle with decimal.js (src/lib/decimal.ts) only. */'
}

export function generateTypesFromOpenApi(spec) {
  const schemas = spec?.components?.schemas
  if (!schemas || typeof schemas !== 'object') {
    throw new Error('OpenAPI schema is missing `components.schemas`.')
  }

  const header = [
    '/*',
    ' * AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.',
    ' *',
    ' * Generated from `openapi/bridle-backend.openapi.json` by `npm run generate:api-types`.',
    ' *',
    ' * MONEY-HANDLING RULE: Every smallest-unit amount field (`amount`, `total_spent`,',
    ' * `cap`, `remaining`, `approved_amount`, `daily_cap`, `per_call_max`, `spent_today`,',
    ' * `remaining_today`) must be converted and calculated with `decimal.js` via',
    ' * `src/lib/decimal.ts` — never use native floating-point arithmetic.',
    ' */',
    '',
  ]

  const blocks = []
  for (const [name, schema] of Object.entries(schemas)) {
    const lines = []
    if (typeof schema.description === 'string' && schema.description.trim() !== '') {
      lines.push(`/** ${schema.description.trim()} */`)
    }

    if (schema.type === 'object' && schema.properties) {
      const required = new Set(Array.isArray(schema.required) ? schema.required : [])
      lines.push(`export interface ${name} {`)
      for (const [propName, propSchema] of Object.entries(schema.properties)) {
        const doc = formatPropertyDoc(propName, propSchema)
        if (doc) lines.push(doc)
        const opt = required.has(propName) ? '' : '?'
        lines.push(`  ${propName}${opt}: ${schemaToTs(propSchema)}`)
      }
      lines.push('}')
    } else if (Array.isArray(schema.enum) && schema.enum.length > 2) {
      lines.push(`export type ${name} =`)
      for (const value of schema.enum) {
        lines.push(`  | ${formatLiteral(value)}`)
      }
    } else {
      lines.push(`export type ${name} = ${schemaToTs(schema)}`)
    }

    blocks.push(lines.join('\n'))
  }

  return `${header.join('\n')}${blocks.join('\n\n')}\n`
}

async function loadSpec(input) {
  if (input.startsWith('http://') || input.startsWith('https://')) {
    const res = await fetch(input)
    if (!res.ok) throw new Error(`Failed to fetch OpenAPI schema from ${input}: HTTP ${res.status}`)
    return res.json()
  }
  return JSON.parse(readFileSync(resolve(input), 'utf8'))
}

function parseArgs(argv) {
  let input = DEFAULT_INPUT
  let output = DEFAULT_OUTPUT
  let check = false

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--check') {
      check = true
    } else if (arg === '--input' && argv[i + 1]) {
      input = argv[++i]
    } else if (arg === '--output' && argv[i + 1]) {
      output = argv[++i]
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }
  return { input, output, check }
}

async function main() {
  const { input, output, check } = parseArgs(process.argv.slice(2))
  const spec = await loadSpec(input)
  const generated = generateTypesFromOpenApi(spec)
  const outputPath = resolve(output)

  if (check) {
    let existing = ''
    try {
      existing = readFileSync(outputPath, 'utf8')
    } catch {
      console.error(`API types drift detected: ${output} does not exist. Run \`npm run generate:api-types\`.`)
      process.exit(1)
    }
    if (existing !== generated) {
      console.error(`API types drift detected: ${output} is out of date with ${input}. Run \`npm run generate:api-types\`.`)
      process.exit(1)
    }
    console.log('API types are up to date.')
    return
  }

  writeFileSync(outputPath, generated, 'utf8')
  console.log(`Generated ${output}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  })
}
