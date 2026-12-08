/**
 * Builder Onboarding module route paths.
 *
 * The host validates the global module route (/module/digital.modula.builder-onboarding) and
 * passes the remaining relative path to the module.
 */
import {MODULE_ID} from '../../src/index.js'

export const MODULE_BASE = '/module/' + MODULE_ID

export const ONBOARDING_PATHS = {
  home: MODULE_BASE,
  settings: MODULE_BASE + '/settings',
} as const
