/**
 * Verify the frontend architecture (the bounded-language guard):
 * entrypoint default-exports defineFrontend with no runtime host
 * wiring, every .tsx is under 500 lines, no raw UI-framework or CSS
 * imports, no runtime callbacks, every route's screen exists and is
 * reachable, every compiled screen has a view and a route in the MPS
 * artifact, the artifact carries the full MPS identity, and the
 * registry summary matches the registries.
 */
import {readdirSync, readFileSync, statSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const results = []
function check(name, ok, detail = '') {
  results.push({name, ok})
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? ' - ' + detail : ''))
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, out)
    else out.push(path)
  }
  return out
}

const frontendFiles = walk(join(ROOT, 'frontend')).filter(
  (file) => (file.endsWith('.tsx') || file.endsWith('.ts')) && !file.endsWith('frontend.manifest.json'),
)

const entrypoint = readFileSync(join(ROOT, 'frontend/index.tsx'), 'utf8')
check('entrypoint default-exports defineFrontend', /export default defineFrontend\(/.test(entrypoint))
check(
  'entrypoint has no runtime host wiring',
  !/from\s+['"]\.\/app\/context['"]/.test(entrypoint) && !/from\s+['"]\.\/lib\/api['"]/.test(entrypoint),
)

for (const file of frontendFiles.filter((entry) => entry.endsWith('.tsx'))) {
  const lines = readFileSync(file, 'utf8').split('\n').length
  check('<500 lines: ' + file.slice(ROOT.length + 1), lines < 500, lines + ' lines')
}

const BANNED = [/from\s+['"]react['"]/, /from\s+['"]react-dom['"]/, /from\s+['"]react-native['"]/, /\.css['"]/, /\.scss['"]/]
for (const file of frontendFiles) {
  const text = readFileSync(file, 'utf8')
  const hit = BANNED.find((pattern) => pattern.test(text))
  check('no raw UI-framework/CSS imports: ' + file.slice(ROOT.length + 1), !hit, hit ? 'matched ' + hit : '')
}

const CALLBACKS = [/onPress\s*=/, /onChange\s*=/, /navigate\?\.\(/, /on[A-Z][A-Za-z]*Change\s*=/]
for (const file of frontendFiles.filter((entry) => entry.endsWith('.tsx'))) {
  const text = readFileSync(file, 'utf8')
  const hit = CALLBACKS.find((pattern) => pattern.test(text))
  check('no runtime callbacks: ' + file.slice(ROOT.length + 1), !hit, hit ? 'matched ' + hit : '')
}

const {ONBOARDING_ROUTES, ONBOARDING_ENTRY_SCREEN} = await import('../dist/frontend/app/routes.js')
const {ONBOARDING_SCREENS} = await import('../dist/frontend/app/screens.js')
const screenIds = new Set(ONBOARDING_SCREENS.map((screen) => screen.id))
for (const route of ONBOARDING_ROUTES) {
  check('route screen exists: ' + route.path + ' -> ' + route.viewId, screenIds.has(route.viewId))
}
check('entry screen exists in the registry', screenIds.has(ONBOARDING_ENTRY_SCREEN), ONBOARDING_ENTRY_SCREEN)
for (const screen of ONBOARDING_SCREENS) {
  check('screen is reachable from a route: ' + screen.id, ONBOARDING_ROUTES.some((route) => route.viewId === screen.id))
}

const compiled = JSON.parse(readFileSync(join(ROOT, 'frontend/frontend.manifest.json'), 'utf8'))
const compiledViewIds = new Set(compiled.views.map((view) => view.id))
const compiledRouteIds = new Set(compiled.routes.map((route) => route.viewId))
const compiledScreens = ONBOARDING_SCREENS.filter((entry) => entry.compiled)
for (const screen of compiledScreens) {
  check('compiled view exists: ' + screen.id, compiledViewIds.has(screen.id))
  check('compiled route exists: ' + screen.id, compiledRouteIds.has(screen.id))
}
check('compiled artifact view count matches the compiled screens', compiled.views.length === compiledScreens.length, compiled.views.length + ' views')
check('compiled artifact route count matches the compiled screens', compiled.routes.length === compiledScreens.length, compiled.routes.length + ' routes')

const product = JSON.parse(readFileSync(join(ROOT, 'modula.product.json'), 'utf8'))
check(
  'MPS artifact identity matches the product manifest',
  compiled.productId === product.identity.id && compiled.releaseVersion === product.identity.version &&
    compiled.mode === product.frontend?.mode && compiled.schema === 'modula.frontend.1.0' &&
    compiled.frontendSchemaVersion === '1.0.0' && compiled.mpsVersion === product.productStandard &&
    typeof compiled.$schema === 'string',
)
check(
  'product manifest binds the MPS artifact (path, mediaType, sha256, entryView)',
  product.frontend?.artifact?.path === 'frontend/frontend.manifest.json' &&
    product.frontend?.artifact?.mediaType === 'application/vnd.modula.frontend+json' &&
    product.frontend?.artifact?.entryView === compiled.entry &&
    /^[a-f0-9]{64}$/.test(product.frontend?.artifact?.sha256 ?? ''),
)
check('MPS artifact settings use the real shape ({viewId})', compiled.settings?.viewId === 'settings')
check(
  'MPS artifact platforms are ios | android | web only',
  JSON.stringify(compiled.platformRequirements?.platforms) === JSON.stringify(['ios', 'android', 'web']),
)

const summary = JSON.parse(readFileSync(join(ROOT, 'frontend/builder-onboarding-frontend.summary.json'), 'utf8'))
const manifest = JSON.parse(readFileSync(join(ROOT, 'module.manifest.json'), 'utf8'))
check('frontend summary moduleId + version match the manifest', summary.moduleId === manifest.moduleId && summary.version === manifest.version)
check(
  'frontend summary routes match the registry',
  summary.routes.length === ONBOARDING_ROUTES.length &&
    summary.routes.every((route, index) => route.screenId === ONBOARDING_ROUTES[index].viewId && route.path === ONBOARDING_ROUTES[index].path),
)
check(
  'frontend summary screens match the registry',
  summary.screens.length === ONBOARDING_SCREENS.length &&
    summary.screens.every((screen, index) => screen.id === ONBOARDING_SCREENS[index].id),
)

const failures = results.filter((result) => !result.ok)
console.log('\n' + (results.length - failures.length) + '/' + results.length + ' checks passed' + (failures.length ? ', ' + failures.length + ' failed' : ''))
if (failures.length > 0) process.exit(1)
