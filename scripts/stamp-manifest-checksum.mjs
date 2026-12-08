/**
 * Stamp the manifest checksums.
 *
 * The checksum is `sha256Hex(stableJson(manifest))` where stableJson sorts
 * keys recursively (localeCompare), drops undefined, and emits compact
 * JSON — computed over the manifest with `integrity.manifestSha256`
 * blanked (`''`), per `canonical-manifest.ts` in the server repo.
 *
 * This script:
 * - computes and writes `integrity.manifestSha256` in
 *   `module.manifest.json` and in `modula.module.json`,
 * - fills `presentation.icon.sha256` in `modula.product.json` from
 *   `assets/icon.svg`,
 * - fills `release.provenance.manifestSha256` (the MPS canonical
 *   self-hash of `modula.product.json` — see below) and
 *   `release.provenance.frontendSha256` (the sha256 of
 *   `frontend/frontend.manifest.json`) in `modula.product.json`.
 *
 * The source commits stay the unbound placeholder (40 zeros) until the
 * module repo exists — they are filled at packaging, never here.
 * Idempotent: running it twice gives the same result (the checksum is
 * computed with the field blanked, so the stored value never feeds back
 * into the next computation).
 */
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ZERO_SHA = '0'.repeat(64)
const ZERO_COMMIT = '0'.repeat(40)

function stableJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map((entry) => stableJson(entry)).join(',')}]`
  const keys = Object.keys(value)
    .filter((key) => value[key] !== undefined)
    .sort((a, b) => a.localeCompare(b))
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`
}

function sha256Hex(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

function loadJson(path) {
  return JSON.parse(readFileSync(join(ROOT, path), 'utf8'))
}

function saveJson(path, value) {
  writeFileSync(join(ROOT, path), `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

function manifestChecksum(manifest) {
  const blanked = structuredClone(manifest)
  blanked.integrity = {...blanked.integrity, manifestSha256: ''}
  return sha256Hex(stableJson(blanked))
}

// Canonical manifest.
const manifest = loadJson('module.manifest.json')
const manifestSha = manifestChecksum(manifest)
manifest.integrity = {...manifest.integrity, manifestSha256: manifestSha}
saveJson('module.manifest.json', manifest)
console.log(`module.manifest.json manifestSha256: ${manifestSha}`)

// Authoring manifest (same rule, its own checksum).
const authoring = loadJson('modula.module.json')
const authoringSha = manifestChecksum(authoring)
authoring.integrity = {...authoring.integrity, manifestSha256: authoringSha}
saveJson('modula.module.json', authoring)
console.log(`modula.module.json manifestSha256: ${authoringSha}`)

// Frontend artifact + icon + product provenance.
const frontendManifest = readFileSync(join(ROOT, 'frontend/frontend.manifest.json'), 'utf8')
const frontendSha = sha256Hex(frontendManifest)
const icon = readFileSync(join(ROOT, 'assets/icon.svg'))
const iconSha = createHash('sha256').update(icon).digest('hex')

// The product manifest's provenance hash is the MPS canonical self-hash
// (the same value the shared MPS frontend compiler stamps in
// `compile-frontend.mjs`): sha256 over the canonical product manifest —
// keys sorted recursively, pretty-printed, trailing newline — with
// `release.provenance.manifestSha256` itself blanked. It is NOT the
// module manifest checksum above; the two manifests hash separately.
function canonicalProductBytes(value) {
  if (Array.isArray(value)) return value.map(canonicalProductBytes)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, canonicalProductBytes(child)]),
  )
}
function productManifestSha256(productManifest) {
  const blanked = structuredClone(productManifest)
  blanked.release = {...blanked.release, provenance: {...blanked.release.provenance, manifestSha256: ''}}
  return sha256Hex(`${JSON.stringify(canonicalProductBytes(blanked), null, 2)}\n`)
}

const product = loadJson('modula.product.json')
product.presentation.icon.sha256 = iconSha
product.release.provenance.frontendSha256 = frontendSha
const productSha = productManifestSha256(product)
product.release.provenance.manifestSha256 = productSha
saveJson('modula.product.json', product)
console.log(`modula.product.json icon sha256: ${iconSha}`)
console.log(`modula.product.json provenance.manifestSha256: ${productSha}`)
console.log(`modula.product.json provenance.frontendSha256: ${frontendSha}`)
console.log('Source commits left as the unbound placeholder (40 zeros) — filled at packaging.')
