/**
 * Frontend registry tests - routes, screens, actions and navigation
 * agree with each other and with the manifest; settings defaults match
 * the manifest and the settings schema.
 */
import {readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {describe, expect, it} from 'vitest'
import {ONBOARDING_ROUTES} from '../frontend/app/routes.js'
import {ONBOARDING_SCREENS} from '../frontend/app/screens.js'
import {ONBOARDING_ACTIONS} from '../frontend/app/actions.js'
import {ONBOARDING_NAVIGATION} from '../frontend/app/navigation.js'
import {DEFAULT_ONBOARDING_SETTINGS} from '../src/types.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(join(ROOT, 'module.manifest.json'), 'utf8'))

describe('frontend registries', () => {
  it('has 2 routes, 2 screens, 0 actions', () => {
    expect(ONBOARDING_ROUTES).toHaveLength(2)
    expect(ONBOARDING_SCREENS).toHaveLength(2)
    expect(ONBOARDING_ACTIONS).toHaveLength(0)
    expect(manifest.contributions.functions).toHaveLength(0)
  })

  it('has every route screen in the registry and every screen reachable', () => {
    const screenIds = new Set(ONBOARDING_SCREENS.map((screen) => screen.id))
    for (const route of ONBOARDING_ROUTES) expect(screenIds.has(route.viewId)).toBe(true)
    for (const screen of ONBOARDING_SCREENS) {
      expect(ONBOARDING_ROUTES.some((route) => route.viewId === screen.id)).toBe(true)
    }
  })

  it('has the screen routes matching the manifest routes', () => {
    const manifestPaths = new Set(manifest.contributions.routes.map((route: {path: string}) => route.path))
    expect(manifestPaths.size).toBe(2)
    for (const screen of ONBOARDING_SCREENS) expect(manifestPaths.has(screen.path)).toBe(true)
  })

  it('has navigation covering every screen', () => {
    expect(ONBOARDING_NAVIGATION.kind).toBe('tabs')
    expect(ONBOARDING_NAVIGATION.items.map((item) => item.id)).toEqual(ONBOARDING_SCREENS.map((screen) => screen.id))
  })

  it('has settings defaults matching the manifest, covered by the schema', () => {
    expect(DEFAULT_ONBOARDING_SETTINGS).toEqual(manifest.extensions.settingsDefaults)
    const schema = JSON.parse(readFileSync(join(ROOT, 'schemas/builder-onboarding-settings.v1.schema.json'), 'utf8'))
    for (const key of Object.keys(manifest.extensions.settingsDefaults)) {
      expect(schema.properties[key]).toBeDefined()
    }
  })
})
