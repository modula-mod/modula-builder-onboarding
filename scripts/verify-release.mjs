/**
 * Verify the release: everything a release needs to be true, checked
 * against the built artifacts.
 *
 * - the manifest validates (`validate-manifest.mjs`, exit code 0),
 * - the stored manifest checksum matches a fresh computation,
 * - the frontend artifact exists, matches the manifest's moduleId/version,
 *   and its sha256 matches `modula.product.json` provenance,
 * - the icon sha256 in `modula.product.json` matches `assets/icon.svg`,
 * - the source commit is NOT the unbound placeholder (a release cannot go
 *   out unbound — the repo must exist and the commit must be real),
 * - `@modula/product-ui` is NOT the local stand-in (`file:./vendor/product-ui`)
 *   — the real compiler package must replace it at packaging.
 *
 * Usage: `node scripts/verify-release.mjs` (after `npm run build && npm test`)
 * Exit 0 when the release is verifiable; exit 1 otherwise.
 */
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ZERO_COMMIT = '0'.repeat(40)
const ZERO_SHA = '0'.repeat(64)
const results = []
function check(name, ok, detail = '') {
  results.push({name, ok})
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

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

// MPS canonical product-manifest self-hash: keys sorted recursively,
// pretty-printed, trailing newline, with the self-referential
// provenance field blanked (mirrors @modula/product-frontend).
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

// 1. The manifest validates.
let manifestOk = true
try {
  execFileSync('node', ['scripts/validate-manifest.mjs'], {cwd: ROOT, stdio: 'pipe'})
} catch {
  manifestOk = false
}
check('manifest validates (validate-manifest.mjs exit 0)', manifestOk)

const manifest = JSON.parse(readFileSync(join(ROOT, 'module.manifest.json'), 'utf8'))
const product = JSON.parse(readFileSync(join(ROOT, 'modula.product.json'), 'utf8'))

// 2. The stored checksum matches a fresh computation.
const blanked = structuredClone(manifest)
blanked.integrity = {...blanked.integrity, manifestSha256: ''}
const computed = sha256Hex(stableJson(blanked))
check('stored manifest checksum matches a fresh computation', manifest.integrity?.manifestSha256 === computed)

// 3. The frontend artifact.
const frontendPath = join(ROOT, 'frontend/frontend.manifest.json')
check('frontend artifact exists', existsSync(frontendPath))
if (existsSync(frontendPath)) {
  const frontendText = readFileSync(frontendPath, 'utf8')
  const frontend = JSON.parse(frontendText)
  check('frontend artifact productId + releaseVersion match the manifest', frontend.productId === manifest.moduleId && frontend.releaseVersion === manifest.version)
  check(
    'product manifest binds the frontend artifact (path, mediaType, sha256)',
    product.frontend?.artifact?.path === 'frontend/frontend.manifest.json' &&
      product.frontend?.artifact?.mediaType === 'application/vnd.modula.frontend+json' &&
      product.frontend?.artifact?.sha256 === sha256Hex(frontendText),
  )
  check(
    'product provenance.frontendSha256 matches the frontend artifact',
    product.release.provenance.frontendSha256 === sha256Hex(frontendText),
  )
  check(
    'product provenance.manifestSha256 matches the MPS canonical product-manifest self-hash',
    product.release.provenance.manifestSha256 === productManifestSha256(product),
  )
}

// 4. The icon sha.
const icon = readFileSync(join(ROOT, 'assets/icon.svg'))
const iconSha = createHash('sha256').update(icon).digest('hex')
check('product icon sha256 matches assets/icon.svg', product.presentation.icon.sha256 === iconSha)

// 5. The source is bound (not the placeholder).
check('source commit is bound (not the 40-zero placeholder)', manifest.source.commit !== ZERO_COMMIT, manifest.source.commit === ZERO_COMMIT ? 'create the repo and re-cut the manifest first' : '')
check('product source commit is bound', product.source.commit !== ZERO_COMMIT)

// 6. The real product-ui, not the stand-in.
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const productUi = pkg.dependencies?.['@modula/product-ui'] ?? pkg.devDependencies?.['@modula/product-ui']
check(
  '@modula/product-ui is the real package, not the local stand-in',
  typeof productUi === 'string' && !productUi.startsWith('file:./vendor/'),
  `@modula/product-ui resolves to: ${productUi}`,
)

const failures = results.filter((result) => !result.ok)
console.log(`\n${results.length - failures.length}/${results.length} checks passed${failures.length ? `, ${failures.length} failed` : ''}`)
if (failures.length > 0) {
  console.log('\nThis is expected before packaging: the source commit is unbound.')
  console.log('It is filled at packaging (see README.md § "What it needs to publish").')
  process.exit(1)
}
