/**
 * Builder Onboarding module frontend - the compiled MPS frontend definition.
 * This file is compiler input, not runtime code: the host loads the
 * compiled artifact (frontend/frontend.manifest.json). Route paths
 * are product-local: the registry paths with the mount prefix
 * stripped (home is /).
 */
import {defineFrontend, EmptyState, ErrorState, LoadingState, route, screen} from '@modula/product-ui'
import {openSettings, saveSettings} from './app/compiled-actions'
import {ChecklistScreen} from './screens/ChecklistScreen'
import {SettingsScreen} from './screens/SettingsScreen'

export default defineFrontend({
  mode: 'declarative',
  entry: 'home',
  hostRuntime: {versionRange: '>=1.0.0 <2.0.0'},
  routes: [
    route('/', 'home'),
    route('/settings', 'settings'),
  ],
  screens: [
    screen('home', 'dashboard', 'Builder Onboarding', ChecklistScreen, {
      states: {
        loading: <LoadingState label="Loading..." />,
        empty: <EmptyState label="Nothing here yet" />,
        error: <ErrorState label="Something went wrong" />,
      },
    }),
    screen('settings', 'settings', 'Builder Onboarding settings', SettingsScreen, {
      states: {
        loading: <LoadingState label="Loading..." />,
        error: <ErrorState label="Something went wrong" />,
      },
    }),
  ],
  actions: [
    openSettings,
    saveSettings,
  ],
  navigation: {
    rootView: 'home',
    tabs: [
      {id: 'home', viewId: 'home', label: 'Builder Onboarding'},
      {id: 'settings', viewId: 'settings', label: 'Builder Onboarding settings'},
    ],
    backBehavior: 'host',
  },
  settings: {viewId: 'settings'},
  capabilities: {required: [], optional: []},
  platformRequirements: {platforms: ['ios', 'android', 'web']},
  accessibility: {declaration: 'host-baseline-with-product-semantics', screenReader: true, scalableText: true, keyboardNavigation: true, reduceMotion: true},
})
