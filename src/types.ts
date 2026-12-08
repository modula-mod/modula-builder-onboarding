/**
 * Domain types for the Builder Onboarding module.
 *
 * Every shape mirrors the Greenfield API contracts the checklist reads:
 * - GET /v1/developer/board - programme: null means NOT_ENROLLED
 *   (mapped in mapDeveloperBoard, documented there).
 * - GET /v1/developer/publishers - the caller's publishers with
 *   namespaces and verification status.
 * - GET /v1/forge/drafts - the caller's Forge drafts plus a summary
 *   {total, byStatus, hasDraft, hasSubmitted, hasPublished}, where
 *   hasSubmitted means any draft ever reached in_review, approved,
 *   rejected or published.
 */

export type ProgrammeState = 'PENDING' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED' | 'TERMINATED'

export type EnrolmentState = ProgrammeState | 'NOT_ENROLLED'

export type BoardProduct = {
  productId: string
  displayName?: string
  kind?: string
  state?: string
}

export type DeveloperBoardRaw = {
  programme: {state: ProgrammeState; stateReason?: string} | null
  profile?: {accountId?: string; displayName?: string} | null
  organisations?: unknown[]
  products?: BoardProduct[]
  counts?: Record<string, number>
}

export type DeveloperBoard = {
  programme: {state: ProgrammeState; stateReason?: string} | null
  programmeState: EnrolmentState
  programmeReason: string | null
  products: BoardProduct[]
  counts: Record<string, number>
}

export function mapDeveloperBoard(raw: DeveloperBoardRaw): DeveloperBoard {
  return {
    programme: raw.programme ?? null,
    programmeState: raw.programme ? raw.programme.state : 'NOT_ENROLLED',
    programmeReason: raw.programme?.stateReason ?? null,
    products: raw.products ?? [],
    counts: raw.counts ?? {},
  }
}

export type PublisherNamespace = {
  namespace: string
  verified?: boolean
  status?: string
  verificationStatus?: string
}

export function namespaceVerified(entry: PublisherNamespace): boolean {
  return entry.verified === true || entry.status === 'verified' || entry.verificationStatus === 'verified'
}

export type Publisher = {
  publisherId: string
  displayName?: string
  status?: string
  verificationStatus?: string
  namespaces?: PublisherNamespace[]
}

export type ForgeDraft = {
  draftId: string
  moduleId: string
  version: string
  status: string
  createdAt?: string
  updatedAt?: string
}

export type ForgeDraftsSummary = {
  total: number
  byStatus: Record<string, number>
  hasDraft: boolean
  hasSubmitted: boolean
  hasPublished: boolean
}

export type ForgeDraftsResult = {
  drafts: ForgeDraft[]
  summary: ForgeDraftsSummary
}

const SUBMITTED_STATUSES = ['in_review', 'approved', 'rejected', 'published']

export function summariseForgeDrafts(drafts: ForgeDraft[]): ForgeDraftsSummary {
  const byStatus: Record<string, number> = {}
  for (const draft of drafts) byStatus[draft.status] = (byStatus[draft.status] ?? 0) + 1
  return {
    total: drafts.length,
    byStatus,
    hasDraft: drafts.length > 0,
    hasSubmitted: drafts.some((draft) => SUBMITTED_STATUSES.includes(draft.status)),
    hasPublished: drafts.some((draft) => draft.status === 'published'),
  }
}

/** Normalise the drafts response: a bare list, or an object carrying the
 *  list (items or drafts) and optionally the server summary. A missing
 *  summary is derived from the list, never invented beyond it. */
export function parseForgeDrafts(data: unknown): ForgeDraftsResult {
  if (Array.isArray(data)) {
    const drafts = data as ForgeDraft[]
    return {drafts, summary: summariseForgeDrafts(drafts)}
  }
  const record = (data ?? {}) as {items?: ForgeDraft[]; drafts?: ForgeDraft[]; summary?: ForgeDraftsSummary}
  const drafts = record.items ?? record.drafts ?? []
  return {drafts, summary: record.summary ?? summariseForgeDrafts(drafts)}
}

export type OnboardingSettings = {
  displayDensity: 'comfortable' | 'compact'
  listPageSize: number
}

export const DEFAULT_ONBOARDING_SETTINGS: OnboardingSettings = {
  displayDensity: 'comfortable',
  listPageSize: 20,
}
