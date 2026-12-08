/**
 * Onboarding step derivation - fixtures against the pure function.
 * A step is checked only when the state says so.
 */
import {describe, expect, it} from 'vitest'
import {deriveOnboardingProgress, deriveOnboardingSteps} from '../src/onboarding.js'
import {mapDeveloperBoard, parseForgeDrafts, type Publisher} from '../src/types.js'

const NO_DRAFTS = parseForgeDrafts([])
const FRESH_BOARD = mapDeveloperBoard({programme: null, products: [], counts: {}})

describe('onboarding step derivation', () => {
  it('fresh account: nothing is complete', () => {
    const progress = deriveOnboardingProgress(FRESH_BOARD, [], NO_DRAFTS)
    expect(progress.steps.map((step) => step.complete)).toEqual([false, false, false, false, false])
    expect(progress.completedCount).toBe(0)
    expect(progress.done).toBe(false)
    expect(progress.steps[0]!.note).toBe('Not enrolled yet')
    expect(progress.steps.map((step) => step.targetPath)).toEqual([
      '/module/digital.modula.builder/enrolment',
      '/module/digital.modula.builder/publishers',
      '/module/digital.modula.builder/publishers',
      '/module/digital.modula.builder/submissions',
      '/module/digital.modula.builder/submissions',
    ])
  })

  it('pending enrolment shows awaiting approval, not complete', () => {
    const board = mapDeveloperBoard({programme: {state: 'PENDING'}, products: [], counts: {}})
    const steps = deriveOnboardingSteps(board, [], NO_DRAFTS)
    expect(steps[0]!.complete).toBe(false)
    expect(steps[0]!.note).toBe('Awaiting approval')
  })

  it('enrolled with a publisher: steps 1-2 complete, step 3 incomplete while the namespace is unverified', () => {
    const board = mapDeveloperBoard({programme: {state: 'ACTIVE'}, products: [], counts: {}})
    const publishers: Publisher[] = [{publisherId: 'pub-1', namespaces: [{namespace: 'digital.example', verified: false, status: 'pending'}]}]
    const steps = deriveOnboardingSteps(board, publishers, NO_DRAFTS)
    expect(steps.map((step) => step.complete)).toEqual([true, true, false, false, false])
  })

  it('a verified namespace completes step 3', () => {
    const board = mapDeveloperBoard({programme: {state: 'ACTIVE'}, products: [], counts: {}})
    const publishers: Publisher[] = [{publisherId: 'pub-1', namespaces: [{namespace: 'digital.example', status: 'verified'}]}]
    const steps = deriveOnboardingSteps(board, publishers, NO_DRAFTS)
    expect(steps[2]!.complete).toBe(true)
  })

  it('a board product completes step 4 without a draft', () => {
    const board = mapDeveloperBoard({programme: {state: 'ACTIVE'}, products: [{productId: 'digital.modula.example'}], counts: {}})
    const steps = deriveOnboardingSteps(board, [], NO_DRAFTS)
    expect(steps[3]!.complete).toBe(true)
    expect(steps[4]!.complete).toBe(false)
  })

  it('a submitted draft completes steps 4 and 5, and a full fixture is done', () => {
    const board = mapDeveloperBoard({programme: {state: 'ACTIVE'}, products: [], counts: {}})
    const publishers: Publisher[] = [{publisherId: 'pub-1', namespaces: [{namespace: 'digital.example', verified: true}]}]
    const drafts = parseForgeDrafts({
      items: [{draftId: 'd-1', moduleId: 'digital.modula.example', version: '1.0.0', status: 'in_review'}],
      summary: {total: 1, byStatus: {in_review: 1}, hasDraft: true, hasSubmitted: true, hasPublished: false},
    })
    const progress = deriveOnboardingProgress(board, publishers, drafts)
    expect(progress.steps.map((step) => step.complete)).toEqual([true, true, true, true, true])
    expect(progress.completedCount).toBe(5)
    expect(progress.done).toBe(true)
  })

  it('an unsubmitted draft completes step 4 only', () => {
    const board = mapDeveloperBoard({programme: {state: 'ACTIVE'}, products: [], counts: {}})
    const drafts = parseForgeDrafts([{draftId: 'd-1', moduleId: 'digital.modula.example', version: '1.0.0', status: 'draft'}])
    const steps = deriveOnboardingSteps(board, [], drafts)
    expect(steps[3]!.complete).toBe(true)
    expect(steps[4]!.complete).toBe(false)
  })
})
