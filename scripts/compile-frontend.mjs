/**
 * Compile the MPS frontend artifact (`frontend/frontend.manifest.json`).
 *
 * Runs the shared MPS frontend compiler (`@modula/product-frontend` from
 * the sibling `modula-product-standard` repo) over `frontend/index.tsx`
 * (the compiled `defineFrontend` definition). The shared compiler:
 *
 * - compiles the authored views/routes/actions with the real
 *   `@modula/product-ui-compiler`,
 * - stamps the full MPS artifact identity onto the result — `$schema`,
 *   `schema`, `frontendSchemaVersion`, `mpsVersion`, `productId` and
 *   `releaseVersion`, taken from `modula.product.json`, with the
 *   artifact `mode` taken from the authored definition,
 * - validates the artifact with the MPS frontend validator (the build
 *   fails on any diagnostic),
 * - writes the canonical artifact bytes to the MPS default artifact
 *   path, `frontend/frontend.manifest.json`, and
 * - binds the artifact in `modula.product.json`: the `frontend` block
 *   (mode + artifact path / mediaType / sha256 / schemaVersion /
 *   entryView) and `release.provenance.frontendSha256`. A product
 *   manifest with no `frontend` block yet gets one initialised from
 *   the compiled artifact.
 *
 * No timestamp, so the same sources always produce the same bytes.
 *
 * The compiler is resolved through the `../modula-product-standard`
 * sibling (see `package.json`: the real `@modula/product-ui` is a
 * `file:../modula-product-standard/packages/product-ui` dependency, and
 * the frontend compiler lives in the same repo). The compiler packages
 * are NOT package dependencies — their own dependency is a pnpm
 * `workspace:*` reference npm cannot install — so this script imports
 * the built `dist` directly. That is the same route the tests use
 * (`tests/compiled-frontend.test.ts` runs this script and asserts on
 * the fresh artifact).
 *
 * The Builder Onboarding-specific registry summary that used to sit at the MPS
 * default path is built separately by
 * `scripts/build-frontend-manifest.mjs` into
 * `frontend/builder-onboarding-frontend.summary.json`.
 *
 * Usage: `node scripts/compile-frontend.mjs` (after `tsc -p tsconfig.json`,
 * so the `.tsx` sources are known to typecheck first)
 */
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const {buildFrontend} = await import(
  '../../modula-product-standard/packages/product-frontend/dist/index.js'
)

const result = buildFrontend(ROOT)
console.log(`frontend/frontend.manifest.json: ${result.bytes.length} bytes, sha256 ${result.sha256}`)
console.log(
  `  ${result.artifact.routes?.length ?? 0} routes, ${result.artifact.views?.length ?? 0} views, ${result.artifact.actions?.length ?? 0} actions`,
)
console.log(`  bound in modula.product.json frontend.artifact (mode ${result.artifact.mode})`)
