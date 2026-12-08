/**
 * Navigation (data). The module's top-level sections, in order.
 */
import {ONBOARDING_PATHS} from '../lib/routes.js'

export type NavigationItem = {id: string; title: string; path: string}

export const ONBOARDING_NAVIGATION: {kind: 'tabs'; items: NavigationItem[]} = {
  kind: 'tabs',
  items: [
    {id: 'home', title: 'Builder Onboarding', path: ONBOARDING_PATHS.home},
    {id: 'settings', title: 'Builder Onboarding settings', path: ONBOARDING_PATHS.settings},
  ],
}
