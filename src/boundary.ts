/**
 * HARD BOUNDARY - Builder Onboarding is read-only and state-honest.
 *
 * The checklist only reads: the developer board, the publishers list and
 * the Forge drafts list. A step is checked only when real server state
 * says so - the module never marks a step complete itself, never enrols
 * anyone, never creates a publisher or a draft, and never holds
 * credentials or a signing key. The work itself happens in the Builder
 * module, which the steps deep-link to.
 *
 * tests/boundary.test.ts enforces the read-only shape mechanically.
 */

export const READ_ONLY = true as const

/** Server paths this module must never call. */
export const FORBIDDEN_MODULE_ENDPOINTS = [
  'POST /v1/developer/programme/enrol',
  'POST /v1/developer/publishers',
  'POST /v1/forge/drafts',
] as const
