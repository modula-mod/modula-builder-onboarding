/**
 * Validate the Builder Onboarding module manifest against the current
 * module-manifest schema — a port of the registry's
 * `validateGreenfieldModuleManifest` rules (as surveyed at server main
 * c9873127), plus a JSON Schema compile of every schema file.
 *
 * Usage: `node scripts/validate-manifest.mjs`
 * Exit 0 when every check passes; exit 1 otherwise. Warnings do not fail
 * the build but are printed (for example the unbound source commit).
 *
 * The checksum check recomputes the manifest checksum the same way the
 * stamp script does (stable JSON, integrity.manifestSha256 blanked) and
 * compares it to the stored value — run `npm run build` (which stamps)
 * before validating a hand-edited manifest.
 */
import {createHash} from 'node:crypto'
import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ZERO_COMMIT = '0'.repeat(40)
const ZERO_SHA = '0'.repeat(64)

const SECTION_NAMES_2_0 = [
  'accessibility', 'actions', 'ai', 'apis', 'appearance', 'automation', 'backend', 'billing',
  'capabilities', 'compatibilityMatrix', 'dependencies', 'diagnostics', 'engines', 'events',
  'exports', 'functions', 'hooks', 'identity', 'imports', 'integrations', 'jobs', 'lifecycle',
  'localization', 'marketplace', 'metrics', 'migrations', 'navigation', 'notifications',
  'offline', 'onboarding', 'optionalDependencies', 'permissions', 'realtime', 'records',
  'routes', 'search', 'services', 'settings', 'storage', 'synchronization', 'telemetry',
  'ui', 'versioning', 'views', 'widgets',
]

const PLATFORMS = new Set(['ios', 'android', 'web', 'desktop', 'server'])
const EXECUTION_MODES = new Set(['declarative', 'builtIn', 'backgroundJob', 'remoteHttp'])
const LICENSE_STATUSES = new Set(['firstParty', 'thirdParty', 'openSource', 'proprietary', 'unknown'])
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/
const REVERSE_DOMAIN = /^[a-z][a-z0-9]*(\.[a-z0-9][a-z0-9-]*)+$/
const HEX_40 = /^[0-9a-f]{40}$/
const HEX_64 = /^[0-9a-f]{64}$/

const results = []
function check(name, ok, detail = '') {
  results.push({name, ok, detail})
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}
function warn(name, detail = '') {
  results.push({name, ok: true, warn: true, detail})
  console.log(`WARN  ${name}${detail ? ` — ${detail}` : ''}`)
}

function stableJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map((entry) => stableJson(entry)).join(',')}]`
  const keys = Object.keys(value)
    .filter((key) => value[key] !== undefined)
    .sort((a, b) => a.localeCompare(b))
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`
}

function manifestChecksum(manifest) {
  const blanked = structuredClone(manifest)
  blanked.integrity = {...blanked.integrity, manifestSha256: ''}
  return createHash('sha256').update(stableJson(blanked), 'utf8').digest('hex')
}

const manifest = JSON.parse(readFileSync(join(ROOT, 'module.manifest.json'), 'utf8'))
const authoring = JSON.parse(readFileSync(join(ROOT, 'modula.module.json'), 'utf8'))
const product = JSON.parse(readFileSync(join(ROOT, 'modula.product.json'), 'utf8'))

// ---- identity ----
check('manifestVersion is 1 or 2', manifest.manifestVersion === 1 || manifest.manifestVersion === 2)
check(
  'V2 requires standardVersion 2.0.0 or 2.1.0',
  manifest.manifestVersion !== 2 || ['2.0.0', '2.1.0'].includes(manifest.standardVersion),
  `standardVersion=${manifest.standardVersion}`,
)
check('moduleId is a lowercase reverse-domain id', REVERSE_DOMAIN.test(manifest.moduleId ?? ''), manifest.moduleId)
check('name is 1–120 chars', typeof manifest.name === 'string' && manifest.name.length >= 1 && manifest.name.length <= 120)
check(
  'description is 1–2000 chars',
  typeof manifest.description === 'string' && manifest.description.length >= 1 && manifest.description.length <= 2000,
)
check('version is semver', SEMVER.test(manifest.version ?? ''), manifest.version)
check('publisher present', Boolean(manifest.publisher?.publisherId) && Boolean(manifest.publisher?.displayName))
check('authoring manifest matches moduleId + version', authoring.moduleId === manifest.moduleId && authoring.version === manifest.version)
check('product manifest matches module id + version', product.identity.id === manifest.moduleId && product.identity.version === manifest.version)

// ---- source ----
const source = manifest.source ?? {}
check('source provider is github', source.provider === 'github')
check('source repository is owner/repo', typeof source.repository === 'string' && /^[^/]+\/[^/]+$/.test(source.repository), source.repository)
check('source commit is a full 40-hex commit', HEX_40.test(source.commit ?? ''), source.commit)
if (source.commit === ZERO_COMMIT) {
  warn('source commit is the unbound placeholder', 'filled at packaging when the repo exists')
}
check('source manifestPath present', typeof source.manifestPath === 'string' && source.manifestPath.length > 0)
check('release tag + asset name present', Boolean(source.releaseTag) && Boolean(source.releaseAssetName))

// ---- license ----
check('license status is a known enum', LICENSE_STATUSES.has(manifest.license?.status), manifest.license?.status)
check('license evidenceIds ≤ 50', Array.isArray(manifest.license?.evidenceIds) && manifest.license.evidenceIds.length <= 50)

// ---- compatibility ----
const compat = manifest.compatibility ?? {}
check('min Greenfield version is semver', SEMVER.test(compat.minimumGreenfieldVersion ?? ''))
check('min host version is semver', SEMVER.test(compat.minimumModulaHostVersion ?? ''))
check(
  'protocolVersions 1–20',
  Array.isArray(compat.protocolVersions) && compat.protocolVersions.length >= 1 && compat.protocolVersions.length <= 20,
)
check(
  'platforms 1–4 from the known set',
  Array.isArray(compat.platforms) &&
    compat.platforms.length >= 1 &&
    compat.platforms.length <= 4 &&
    compat.platforms.every((platform) => PLATFORMS.has(platform)),
  (compat.platforms ?? []).join(','),
)

// ---- permissions ----
check(
  'permissions ≤ 80, each with permission + reason',
  Array.isArray(manifest.permissions) &&
    manifest.permissions.length <= 80 &&
    manifest.permissions.every((entry) => entry.permission && entry.reason),
  `${(manifest.permissions ?? []).length} permissions`,
)

// ---- contributions ----
const contributions = manifest.contributions ?? {}
const groups = ['routes', 'functions', 'settings', 'widgets']
let totalContributions = 0
const seenIds = new Set()
let idsOk = true
for (const group of groups) {
  const items = contributions[group] ?? []
  totalContributions += items.length
  if (items.length > 50) idsOk = false
  for (const item of items) {
    if (!item.id?.startsWith(`${manifest.moduleId}.`)) idsOk = false
    if (seenIds.has(item.id)) idsOk = false
    seenIds.add(item.id)
  }
}
check('contribution ids start with <moduleId>. and are unique', idsOk)
check('contributions ≤ 200 total, each group ≤ 50', totalContributions <= 200, `${totalContributions} total`)
check(
  'routes live under /module/<moduleId>',
  (contributions.routes ?? []).every((route) => route.path?.startsWith(`/module/${manifest.moduleId}`)),
)
check(
  'functions use the v1 shape (mode/inputSchemaRef/outputSchemaRef/executionRequired)',
  (contributions.functions ?? []).every(
    (fn) => fn.mode && fn.inputSchemaRef && fn.outputSchemaRef && typeof fn.executionRequired === 'boolean',
  ),
)
for (const fn of contributions.functions ?? []) {
  check(`function schema refs exist: ${fn.id}`, existsSync(join(ROOT, fn.inputSchemaRef)) && existsSync(join(ROOT, fn.outputSchemaRef)))
}
for (const setting of contributions.settings ?? []) {
  check(`settings schema ref exists: ${setting.id}`, existsSync(join(ROOT, setting.schemaRef)))
}

// ---- lifecycle + integrity ----
check(
  'lifecycle executionMode is known',
  EXECUTION_MODES.has(manifest.lifecycle?.executionMode),
  manifest.lifecycle?.executionMode,
)
check('integrity.manifestSha256 is 64-hex', HEX_64.test(manifest.integrity?.manifestSha256 ?? ''))
const computed = manifestChecksum(manifest)
check(
  'integrity.manifestSha256 matches the computed checksum',
  manifest.integrity?.manifestSha256 === computed,
  manifest.integrity?.manifestSha256 === ZERO_SHA
    ? 'still the placeholder — run npm run build to stamp it'
    : `stored=${manifest.integrity?.manifestSha256?.slice(0, 12)}… computed=${computed.slice(0, 12)}…`,
)

// ---- sectionVersions (V2) ----
if (manifest.manifestVersion === 2) {
  const sections = manifest.sectionVersions ?? {}
  const names = Object.keys(sections)
  const exact =
    names.length === SECTION_NAMES_2_0.length && SECTION_NAMES_2_0.every((name) => names.includes(name))
  check('sectionVersions covers exactly the 45 Standard 2.0 section names', exact, `${names.length} sections`)
  check(
    'sectionVersions are all semver',
    Object.values(sections).every((version) => SEMVER.test(version)),
  )
}

// ---- extensionProduct ----
const ext = manifest.extensionProduct ?? {}
check('extensionProduct requires Standard 2.1', manifest.standardVersion === '2.1.0' || !ext || Object.keys(ext).length === 0)
if (ext.kind === 'module') {
  check('extensionProduct kind=module has targets [] and contributions []', Array.isArray(ext.targets) && ext.targets.length === 0 && Array.isArray(ext.contributions) && ext.contributions.length === 0)
}
check(
  'extensionProduct retention present (metadataNamespace == moduleId)',
  ext.retention?.metadataNamespace === manifest.moduleId && typeof ext.retention?.supportsUserChoice === 'boolean',
)
check(
  'extensionProduct graphPolicy maxDepth 1–16, maxNodes 1–256',
  ext.graphPolicy?.maxDepth >= 1 && ext.graphPolicy?.maxDepth <= 16 && ext.graphPolicy?.maxNodes >= 1 && ext.graphPolicy?.maxNodes <= 256,
)

// ---- authoring manifest functions match the canonical ----
const canonicalFnIds = new Set((contributions.functions ?? []).map((fn) => fn.id))
const authoringFnIds = new Set((authoring.contributions?.functions ?? []).map((fn) => fn.id))
check(
  'authoring manifest functions match the canonical manifest',
  canonicalFnIds.size === authoringFnIds.size && [...canonicalFnIds].every((id) => authoringFnIds.has(id)),
  `${canonicalFnIds.size} canonical, ${authoringFnIds.size} authoring`,
)

// ---- JSON Schemas compile ----
const ajv = new Ajv2020({strict: false})
addFormats(ajv)
const schemaFiles = readdirSync(join(ROOT, 'schemas')).filter((file) => file.endsWith('.schema.json'))
for (const file of schemaFiles) {
  const schema = JSON.parse(readFileSync(join(ROOT, 'schemas', file), 'utf8'))
  ajv.addSchema({...schema, $id: file}, file)
}
for (const file of schemaFiles) {
  try {
    ajv.getSchema(file) ?? ajv.compile(JSON.parse(readFileSync(join(ROOT, 'schemas', file), 'utf8')))
    check(`schema compiles: ${file}`, true)
  } catch (error) {
    check(`schema compiles: ${file}`, false, error.message)
  }
}

const failures = results.filter((result) => !result.ok)
console.log(`\n${results.length - failures.length}/${results.length} checks passed${failures.length ? `, ${failures.length} failed` : ''}`)
if (failures.length > 0) process.exit(1)
