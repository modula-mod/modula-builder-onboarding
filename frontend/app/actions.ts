/**
 * The action registry (data).
 *
 * This module declares no manifest functions: it is a read surface.
 * Its behaviour is navigation (declared route.open actions in
 * frontend/app/compiled-actions.ts) and its installation settings.
 */
export type ModuleAction = {
  id: string
  functionId: string
  title: string
  description: string
  inputSchemaRef: string
  outputSchemaRef: string
  mutating: boolean
}

export const ONBOARDING_ACTIONS: ModuleAction[] = []
