/**
 * Boundary tests - the read-only boundary, enforced mechanically.
 * The API client exposes exactly the expected GET methods, no source
 * file calls a write endpoint, and (for the account surface) no payout
 * surface exists anywhere in src/ or frontend/ outside boundary.ts.
 */
import {readdirSync, readFileSync, statSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {describe, expect, it} from 'vitest'
import {READ_ONLY, FORBIDDEN_MODULE_ENDPOINTS} from '../src/boundary.js'
import {BuilderOnboardingApi} from '../frontend/lib/api.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, out)
    else out.push(path)
  }
  return out
}

describe('read-only boundary', () => {
  it('is read-only and names forbidden write endpoints', () => {
    expect(READ_ONLY).toBe(true)
    expect(FORBIDDEN_MODULE_ENDPOINTS.length).toBeGreaterThan(0)
  })

  it('has exactly the expected API methods', () => {
    const methods = Object.getOwnPropertyNames(BuilderOnboardingApi.prototype).filter((name) => name !== 'constructor').sort()
    expect(methods).toEqual(['getBoard', 'listForgeDrafts', 'listPublishers', 'request'])
  })

  it('has no write-endpoint call anywhere in src/ or frontend/ except boundary.ts', () => {
    const files = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'frontend'))]
      .filter((file) => (file.endsWith('.ts') || file.endsWith('.tsx')) && !file.endsWith('boundary.ts') && !file.endsWith('frontend.manifest.json'))
    const offenders: string[] = []
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      if (text.includes('POST /v1') || text.includes('PATCH /v1') || text.includes('DELETE /v1')) offenders.push(file.slice(ROOT.length + 1))
      if (text.toLowerCase().includes('payout')) offenders.push(file.slice(ROOT.length + 1) + ' (payout)')
    }
    expect(offenders).toEqual([])
  })
})
