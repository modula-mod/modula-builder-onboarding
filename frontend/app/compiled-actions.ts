/**
 * Declared actions for the compiled frontend. Navigation is
 * route.open to declared product-local routes; saving settings is a
 * settings.update action. This module declares no manifest functions
 * (it is a read surface), so there are no function.invoke actions.
 * Compiler input only: action() throws at runtime.
 */
import {action} from '@modula/product-ui'

export const openSettings = action({id: 'openSettings', family: 'route.open', label: 'Open builder onboarding settings', route: '/settings'})

export const saveSettings = action({id: 'saveSettings', family: 'settings.update', label: 'Save settings', inputBinding: 'onboardingSettings'})
