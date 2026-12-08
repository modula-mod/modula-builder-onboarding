/**
 * Manifest tests - the three manifests agree, the dependency chain is
 * declared identically in all three forms (MPS dependencies with kind
 * required; 2.1 dependencyGraph.requires; Greenfield dependencies with
 * optional false), and the checksum stamps are valid.
 */
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {describe, expect, it} from 'vitest'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(join(ROOT, 'module.manifest.json'), 'utf8'))
const authoring = JSON.parse(readFileSync(join(ROOT, 'modula.module.json'), 'utf8'))
const product = JSON.parse(readFileSync(join(ROOT, 'modula.product.json'), 'utf8'))

// Tiny range checks for the two house syntaxes. MPS uses ^1.0.0; the
// 2.1 and Greenfield forms use >=1.0.0 <2.0.0. For the 1.x line they
// must accept identical version sets.
function parseVersion(v: string): number[] {
  return v.split('.').map((part) => Number(part))
}
function cmp(a: string, b: string): number {
  const pa = parseVersion(a); const pb = parseVersion(b)
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0)
  }
  return 0
}
function satisfiesCaret(version: string, range: string): boolean {
  const base = range.slice(1)
  return cmp(version, base) >= 0 && parseVersion(version)[0] === parseVersion(base)[0]
}
function satisfiesComparatorRange(version: string, range: string): boolean {
  for (const part of range.split(' ')) {
    if (part.startsWith('>=')) { if (cmp(version, part.slice(2)) < 0) return false }
    else if (part.startsWith('<=')) { if (cmp(version, part.slice(2)) > 0) return false }
    else if (part.startsWith('>')) { if (cmp(version, part.slice(1)) <= 0) return false }
    else if (part.startsWith('<')) { if (cmp(version, part.slice(1)) >= 0) return false }
    else if (cmp(version, part) !== 0) return false
  }
  return true
}
function stableJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map((entry) => stableJson(entry)).join(',') + ']'
  const record = value as Record<string, unknown>
  const keys = Object.keys(record).filter((key) => record[key] !== undefined).sort((a, b) => a.localeCompare(b))
  return '{' + keys.map((key) => JSON.stringify(key) + ':' + stableJson(record[key])).join(',') + '}'
}
function canonicalProductBytes(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalProductBytes)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, canonicalProductBytes(child)]),
  )
}

describe('Builder Onboarding manifest', () => {
  it('is digital.modula.builder-onboarding, v2 / Standard 2.1.0, version 1.0.0', () => {
    expect(manifest.moduleId).toBe('digital.modula.builder-onboarding')
    expect(manifest.version).toBe('1.0.0')
    expect(manifest.manifestVersion).toBe(2)
    expect(manifest.standardVersion).toBe('2.1.0')
  })

  it('has id and version agreement across all three manifests', () => {
    expect(authoring.moduleId).toBe(manifest.moduleId)
    expect(authoring.version).toBe(manifest.version)
    expect(product.identity.id).toBe(manifest.moduleId)
    expect(product.identity.version).toBe(manifest.version)
    expect(product.identity.description).toBe(manifest.description)
  })

  it('has sectionVersions covering exactly the 45 Standard 2.0 sections', () => {
    for (const form of [manifest, authoring]) {
      expect(Object.keys(form.sectionVersions)).toHaveLength(45)
      expect(Object.values(form.sectionVersions).every((version: unknown) => version === '2.1.0')).toBe(true)
    }
  })

  it('declares 2 routes, 0 functions, 1 settings contribution and 1 widget', () => {
    expect(manifest.contributions.routes).toHaveLength(2)
    expect(manifest.contributions.functions).toHaveLength(0)
    expect(manifest.contributions.settings).toHaveLength(1)
    expect(manifest.contributions.widgets).toHaveLength(1)
  })

  it('declares the same required dependency in all three forms', () => {
    const mps = product.dependencies.filter((dep: {type: string}) => dep.type === 'product')
    expect(mps).toEqual([{type: 'product', id: 'digital.modula.builder-account', versionRange: '^1.0.0', kind: 'required'}])
    expect(product.optionalDependencies ?? []).toEqual([])
    const requires = authoring.dependencyGraph.requires
    expect(requires).toHaveLength(1)
    expect(requires[0].moduleId).toBe('digital.modula.builder-account')
    expect(requires[0].versionRange).toBe('>=1.0.0 <2.0.0')
    expect(typeof requires[0].reason).toBe('string')
    expect(requires[0].reason.length).toBeGreaterThan(0)
    expect(authoring.dependencyGraph.optional).toEqual([])
    const greenfield = manifest.dependencies
    expect(greenfield).toHaveLength(1)
    expect(greenfield[0].moduleId).toBe('digital.modula.builder-account')
    expect(greenfield[0].versionRange).toBe('>=1.0.0 <2.0.0')
    expect(greenfield[0].optional).toBe(false)
    expect(greenfield[0].reason).toBe(requires[0].reason)
    const ids = [mps[0].id, requires[0].moduleId, greenfield[0].moduleId]
    expect(new Set(ids).size).toBe(1)
  })

  it('has MPS and comparator ranges accepting identical versions on the 1.x line', () => {
    for (const version of ['0.9.0', '0.9.9', '1.0.0', '1.0.1', '1.9.9', '2.0.0', '2.0.1']) {
      expect(satisfiesCaret(version, '^1.0.0')).toBe(satisfiesComparatorRange(version, '>=1.0.0 <2.0.0'))
    }
    expect(satisfiesCaret('0.9.0', '^1.0.0')).toBe(false)
    expect(satisfiesCaret('1.0.0', '^1.0.0')).toBe(true)
    expect(satisfiesCaret('2.0.0', '^1.0.0')).toBe(false)
    expect(satisfiesComparatorRange('0.9.0', '>=1.0.0 <2.0.0')).toBe(false)
    expect(satisfiesComparatorRange('1.0.0', '>=1.0.0 <2.0.0')).toBe(true)
    expect(satisfiesComparatorRange('2.0.0', '>=1.0.0 <2.0.0')).toBe(false)
  })

  it('has valid checksum stamps on both 2.1 manifests', () => {
    for (const form of [manifest, authoring]) {
      const blanked = structuredClone(form)
      blanked.integrity = {...blanked.integrity, manifestSha256: ''}
      const computed = createHash('sha256').update(stableJson(blanked), 'utf8').digest('hex')
      expect(form.integrity.manifestSha256).toBe(computed)
    }
  })

  it('has a valid product provenance stamp and icon sha', () => {
    const blanked = structuredClone(product)
    blanked.release = {...blanked.release, provenance: {...blanked.release.provenance, manifestSha256: ''}}
    const text = JSON.stringify(canonicalProductBytes(blanked), null, 2) + '\n'
    const computed = createHash('sha256').update(text, 'utf8').digest('hex')
    expect(product.release.provenance.manifestSha256).toBe(computed)
    const icon = readFileSync(join(ROOT, 'assets/icon.svg'))
    expect(product.presentation.icon.sha256).toBe(createHash('sha256').update(icon).digest('hex'))
    const frontend = readFileSync(join(ROOT, 'frontend/frontend.manifest.json'), 'utf8')
    expect(product.release.provenance.frontendSha256).toBe(createHash('sha256').update(frontend, 'utf8').digest('hex'))
  })

  it('has the lifecycle declarative and the extension product for a module', () => {
    expect(manifest.lifecycle.executionMode).toBe('declarative')
    expect(manifest.extensionProduct.kind).toBe('module')
    expect(manifest.extensionProduct.retention.metadataNamespace).toBe('digital.modula.builder-onboarding')
  })
})
