/**
 * Screen registry (data). One entry per screen: id, title,
 * description, route, kind, declared states, and whether it is
 * compiled into the MPS frontend artifact. All screens here compile.
 */
import {ONBOARDING_PATHS} from '../lib/routes.js'

export type ScreenState = 'loading' | 'empty' | 'error' | 'permissionDenied' | 'offline' | 'unavailable'
export type ScreenKind = 'collection' | 'detail' | 'form' | 'dashboard' | 'settings' | 'emptyState'
export type ScreenEntry = {id: string; title: string; description: string; path: string; kind: ScreenKind; states: ScreenState[]; compiled: boolean}
const ALL_STATES: ScreenState[] = ['loading', 'empty', 'error', 'permissionDenied', 'offline', 'unavailable']
const SETTINGS_STATES: ScreenState[] = ['loading', 'error', 'permissionDenied', 'offline', 'unavailable']

export const ONBOARDING_SCREENS: ScreenEntry[] = [
  {id: 'home', title: 'Builder Onboarding', description: 'The onboarding checklist: five steps, each checked against real server state.', path: ONBOARDING_PATHS.home, kind: 'dashboard', states: ALL_STATES, compiled: true},
  {id: 'settings', title: 'Builder Onboarding settings', description: 'List page size and display density.', path: ONBOARDING_PATHS.settings, kind: 'settings', states: SETTINGS_STATES, compiled: true},
]
