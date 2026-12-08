/**
 * Compiled frontend tests - compile frontend/index.tsx fresh with the
 * real MPS compiler (via scripts/compile-frontend.mjs) and assert on
 * the emitted IR: identity, routes, views, actions, navigation.
 */
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {describe, expect, it} from 'vitest'
import {ONBOARDING_ROUTES} from '../frontend/app/routes.js'
import {ONBOARDING_SCREENS} from '../frontend/app/screens.js'
import {ONBOARDING_NAVIGATION} from '../frontend/app/navigation.js'
import {MODULE_BASE} from '../frontend/lib/routes.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
execFileSync(process.execPath, ['scripts/compile-frontend.mjs'], {cwd: ROOT, stdio: 'pipe'})
const compiled = JSON.parse(readFileSync(join(ROOT, 'frontend/frontend.manifest.json'), 'utf8'))

const toLocalPath = (path: string): string => (path === MODULE_BASE ? '/' : path.slice(MODULE_BASE.length))

describe('compiled frontend', () => {
  it('is a declarative frontend with home as its entry and the full MPS identity', () => {
    expect(compiled.mode).toBe('declarative')
    expect(compiled.entry).toBe('home')
    expect(compiled.hostRuntime).toEqual({versionRange: '>=1.0.0 <2.0.0'})
    expect(compiled.schema).toBe('modula.frontend.1.0')
    expect(compiled.frontendSchemaVersion).toBe('1.0.0')
    expect(compiled.mpsVersion).toBe('1.0')
    expect(compiled.productId).toBe('digital.modula.builder-onboarding')
    expect(compiled.releaseVersion).toBe('1.0.0')
  })

  it('has 2 routes and 2 views matching the registry', () => {
    expect(compiled.routes).toHaveLength(2)
    expect(compiled.views).toHaveLength(2)
    for (const screen of ONBOARDING_SCREENS) {
      const route = compiled.routes.find((entry: {viewId: string}) => entry.viewId === screen.id)
      expect(route, 'compiled route ' + screen.id).toBeDefined()
      expect(route.path).toBe(toLocalPath(screen.path))
      const view = compiled.views.find((entry: {id: string}) => entry.id === screen.id)
      expect(view, 'compiled view ' + screen.id).toBeDefined()
      expect(view.kind).toBe(screen.kind)
      expect(view.title).toBe(screen.title)
    }
    expect(ONBOARDING_ROUTES).toHaveLength(2)
  })

  it('has navigation tabs for every screen', () => {
    expect(compiled.navigation.rootView).toBe('home')
    const tabIds = compiled.navigation.tabs.map((tab: {viewId: string}) => tab.viewId)
    expect(tabIds).toEqual(ONBOARDING_NAVIGATION.items.map((item) => item.id))
  })

  it('has only route.open and settings.update actions - no function.invoke', () => {
    const byFamily = new Map<string, number>()
    for (const action of compiled.actions) byFamily.set(action.family, (byFamily.get(action.family) ?? 0) + 1)
    expect(byFamily.get('route.open')).toBe(1)
    expect(byFamily.get('settings.update')).toBe(1)
    expect(byFamily.get('function.invoke') ?? 0).toBe(0)
    const paths = new Set(compiled.routes.map((route: {path: string}) => route.path))
    for (const action of compiled.actions.filter((entry: {family: string}) => entry.family === 'route.open')) {
      expect(paths.has(action.route)).toBe(true)
    }
  })

  it('has the real defineFrontend shape: settings, capabilities, platforms, accessibility', () => {
    expect(compiled.settings).toEqual({viewId: 'settings'})
    expect(compiled.capabilities).toEqual({required: [], optional: []})
    expect(compiled.platformRequirements).toEqual({platforms: ['ios', 'android', 'web']})
    expect(compiled.accessibility).toEqual({
      declaration: 'host-baseline-with-product-semantics',
      screenReader: true,
      scalableText: true,
      keyboardNavigation: true,
      reduceMotion: true,
    })
  })

  it('declares loading, empty and error states matching the registry (minus host-only states)', () => {
    for (const screen of ONBOARDING_SCREENS) {
      const view = compiled.views.find((entry: {id: string}) => entry.id === screen.id)
      expect(Object.keys(view.states ?? {}).sort()).toEqual(
        screen.states.filter((state) => state !== 'permissionDenied' && state !== 'offline' && state !== 'unavailable').sort(),
      )
    }
  })
})
