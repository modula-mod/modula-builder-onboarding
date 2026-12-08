/**
 * Builder Onboarding - a first-party Modula module.
 *
 * Module entry: the module id, the title, and the host-facing facts.
 * All behaviour lives in frontend/ (declarative UI) and src/types.ts
 * (domain shapes); the API client lives in frontend/lib/api.ts and talks
 * to the Greenfield API through the host-provided session - the module
 * never holds credentials and never holds a signing key.
 */

export const MODULE_ID = 'digital.modula.builder-onboarding'

export const MODULE_VERSION = '1.0.0'

export const MODULE_PUBLISHER_ID = 'modula'

export function getModuleTitle(): string {
  return 'Builder Onboarding'
}

export type ModuleProps = {
  /** Theme tokens provided by host - never hardcode brand colours. */
  colours: {
    accent: string
    text: string
    canvas: string
  }
  /** Namespaced storage key prefix from host. */
  storageNamespace: string
}
