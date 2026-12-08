/**
 * The onboarding checklist derivation - a pure function of the three
 * API responses (developer board, publishers, Forge drafts).
 *
 * A step is checked ONLY when the state says so:
 * 1. Enrol - complete iff the programme state is ACTIVE. PENDING shows
 *    awaiting approval and is NOT complete.
 * 2. Publisher created - the publishers list is non-empty.
 * 3. Namespace verified - any namespace on any publisher is verified.
 * 4. First draft - the drafts list is non-empty, or a developer product
 *    already exists on the board.
 * 5. First submission - the drafts summary hasSubmitted flag.
 *
 * Deep-links are navigation data: the route paths in the Builder module
 * where each step is actually done. This module depends on Builder
 * Account (and through it Builder) being installed - that chain is the
 * point of the module dependency.
 */
import {namespaceVerified, type DeveloperBoard, type ForgeDraftsResult, type Publisher} from './types.js'

export type OnboardingStepId = 'enrol' | 'publisher' | 'namespace' | 'first-draft' | 'first-submission'

export type OnboardingStep = {
  id: OnboardingStepId
  title: string
  description: string
  targetPath: string
  complete: boolean
  note: string | null
}

export type OnboardingProgress = {
  steps: OnboardingStep[]
  completedCount: number
  done: boolean
}

export function deriveOnboardingSteps(
  board: DeveloperBoard,
  publishers: Publisher[],
  drafts: ForgeDraftsResult,
): OnboardingStep[] {
  const enrolComplete = board.programmeState === 'ACTIVE'
  const enrolNote =
    board.programmeState === 'PENDING'
      ? 'Awaiting approval'
      : board.programmeState === 'NOT_ENROLLED'
        ? 'Not enrolled yet'
        : board.programmeReason
  return [
    {
      id: 'enrol',
      title: 'Enrol in the programme',
      description: 'Join the Builder Programme. The step completes when your programme state is ACTIVE.',
      targetPath: '/module/digital.modula.builder/enrolment',
      complete: enrolComplete,
      note: enrolComplete ? null : enrolNote,
    },
    {
      id: 'publisher',
      title: 'Create your publisher',
      description: 'Create the publisher your products are released under.',
      targetPath: '/module/digital.modula.builder/publishers',
      complete: publishers.length > 0,
      note: publishers.length > 0 ? null : 'No publisher yet',
    },
    {
      id: 'namespace',
      title: 'Claim and verify a namespace',
      description: 'Claim a namespace for your publisher and verify it.',
      targetPath: '/module/digital.modula.builder/publishers',
      complete: publishers.some((publisher) => (publisher.namespaces ?? []).some(namespaceVerified)),
      note: null,
    },
    {
      id: 'first-draft',
      title: 'Draft your first module',
      description: 'Start a Forge draft, or ship a first developer product.',
      targetPath: '/module/digital.modula.builder/submissions',
      complete: drafts.drafts.length > 0 || board.products.length > 0,
      note: null,
    },
    {
      id: 'first-submission',
      title: 'Submit for Forge review',
      description: 'Submit a draft for Forge review.',
      targetPath: '/module/digital.modula.builder/submissions',
      complete: drafts.summary.hasSubmitted,
      note: null,
    },
  ]
}

export function deriveOnboardingProgress(
  board: DeveloperBoard,
  publishers: Publisher[],
  drafts: ForgeDraftsResult,
): OnboardingProgress {
  const steps = deriveOnboardingSteps(board, publishers, drafts)
  const completedCount = steps.filter((step) => step.complete).length
  return {steps, completedCount, done: completedCount === steps.length}
}
