import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
// @ts-expect-error ESM script without a .d.ts declaration
import { generateTypesFromOpenApi } from '../../scripts/generate-api-types.mjs'

describe('OpenAPI TypeScript type generation', () => {
  it('matches the committed src/api/generated.ts with zero drift', () => {
    const spec = JSON.parse(readFileSync(resolve(process.cwd(), 'openapi/bridle-backend.openapi.json'), 'utf8'))
    const expected = generateTypesFromOpenApi(spec)
    const committed = readFileSync(resolve(process.cwd(), 'src/api/generated.ts'), 'utf8')
    expect(committed).toBe(expected)
  })

  it('annotates money fields with decimal.js guidance', () => {
    const generated = generateTypesFromOpenApi({
      components: {
        schemas: {
          SamplePayment: {
            type: 'object',
            required: ['amount', 'daily_cap', 'memo'],
            properties: {
              amount: { type: 'integer', 'x-bridle-money': true },
              daily_cap: { type: 'string', description: 'Cap in smallest unit.' },
              memo: { type: 'string' },
            },
          },
        },
      },
    })

    expect(generated).toContain('export interface SamplePayment')
    expect(generated).toContain('amount: number')
    expect(generated).toContain('daily_cap: string')
    expect(generated).toContain('decimal.js')
  })
})
