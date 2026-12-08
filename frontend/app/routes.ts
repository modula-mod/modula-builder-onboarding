/**
 * Frontend route declarations (data).
 *
 * Plain RouteDeclaration values - route() is a compiler-only helper
 * and throws at runtime, so the registry stays plain data. The compiled
 * frontend (frontend/index.tsx) declares the same routes with
 * product-local paths (the registry paths with the /module/digital.modula.builder-onboarding
 * mount prefix stripped, home is /).
 */
import type {RouteDeclaration} from '@modula/product-ui'
import {ONBOARDING_PATHS} from '../lib/routes.js'

export const ONBOARDING_ROUTES: RouteDeclaration[] = [
  {path: ONBOARDING_PATHS.home, viewId: 'home'},
  {path: ONBOARDING_PATHS.settings, viewId: 'settings'},
]

export const ONBOARDING_ENTRY_SCREEN = 'home'
