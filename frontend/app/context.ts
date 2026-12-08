/**
 * The app context every screen receives.
 *
 * The host injects the API origin and a bearer-token provider; the
 * module builds its typed client from them. Screens never construct
 * their own client and never touch credentials.
 */
import {BuilderOnboardingApi, type Host} from '../lib/api.js'
import type {OnboardingSettings} from '../../src/types.js'

export type AppContext = {
  api: BuilderOnboardingApi
  settings: OnboardingSettings
  host: Host
}

export function createAppContext(host: Host, settings: OnboardingSettings): AppContext {
  return {api: new BuilderOnboardingApi(host), settings, host}
}
