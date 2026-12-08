/**
 * Typed Greenfield API client for the Builder Onboarding module.
 *
 * Read-only: every method is a GET against the caller's own rows.
 * Auth comes from the host: the host injects the API origin and a bearer
 * token provider. The module never stores credentials, never builds its
 * own session, and never forwards a raw bearer <redacted> except as the
 * Authorization header of its own API calls.
 *
 * The board mapping lives in src/types.ts (mapDeveloperBoard): the
 * server returns programme: null for a not-enrolled account, and the
 * client maps that to NOT_ENROLLED.
 */
import {mapDeveloperBoard, type DeveloperBoard, type DeveloperBoardRaw, type Publisher, parseForgeDrafts, type ForgeDraftsResult} from '../../src/types.js'

export type ApiErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'VALIDATION_FAILED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'CAPABILITY_UNAVAILABLE'
  | 'CAPABILITY_DISABLED'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status: number

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }

  get notDeployed(): boolean {
    return this.code === 'NOT_FOUND'
  }
}

type SuccessEnvelope<T> = {ok: true; data: T; meta?: {requestId?: string; serverTime?: string}}
type FailureEnvelope = {ok: false; error: {code: string; message: string}}
type Envelope<T> = SuccessEnvelope<T> | FailureEnvelope

export type Host = {
  apiOrigin: string
  getAccessToken: () => Promise<string | null>
  fetchImpl?: typeof fetch
}

const KNOWN_CODES = new Set<string>([
  'UNAUTHENTICATED', 'FORBIDDEN', 'VALIDATION_FAILED', 'NOT_FOUND', 'CONFLICT',
  'CAPABILITY_UNAVAILABLE', 'CAPABILITY_DISABLED', 'RATE_LIMITED', 'SERVER_ERROR',
])

function asErrorCode(code: string): ApiErrorCode {
  return (KNOWN_CODES.has(code) ? code : 'SERVER_ERROR') as ApiErrorCode
}

/** Normalise a list response: a bare array, or an object with items. */
export function parseList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[]
  const record = (data ?? {}) as {items?: T[]}
  return record.items ?? []
}

export class BuilderOnboardingApi {
  private readonly host: Host
  private readonly fetchImpl: typeof fetch

  constructor(host: Host) {
    this.host = host
    this.fetchImpl = host.fetchImpl ?? fetch
  }

  private async request<T>(path: string): Promise<T> {
    const token = await this.host.getAccessToken()
    const headers: Record<string, string> = {'Content-Type': 'application/json'}
    if (token) headers['Authorization'] = 'Bearer ' + token
    const response = await this.fetchImpl(this.host.apiOrigin + path, {method: 'GET', headers})
    let envelope: Envelope<T>
    try {
      envelope = (await response.json()) as Envelope<T>
    } catch {
      throw new ApiError('SERVER_ERROR', 'Unreadable response from ' + path, response.status)
    }
    if (envelope.ok) return envelope.data
    throw new ApiError(asErrorCode(envelope.error.code), envelope.error.message, response.status)
  }

  /** My programme board, with programme: null mapped to NOT_ENROLLED. */
  async getBoard(): Promise<DeveloperBoard> {
    const raw = await this.request<DeveloperBoardRaw>('/v1/developer/board')
    return mapDeveloperBoard(raw)
  }

  /** The publishers I own, with namespaces and verification status. */
  async listPublishers(): Promise<Publisher[]> {
    const data = await this.request<unknown>('/v1/developer/publishers')
    return parseList<Publisher>(data)
  }

  /** My Forge drafts plus the summary the checklist derives step 5 from. */
  async listForgeDrafts(): Promise<ForgeDraftsResult> {
    const data = await this.request<unknown>('/v1/forge/drafts')
    return parseForgeDrafts(data)
  }

}
