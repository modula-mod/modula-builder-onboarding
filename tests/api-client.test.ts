/**
 * API client tests - envelope handling, the board mapping (null
 * programme becomes NOT_ENROLLED), publishers and the Forge drafts
 * list + summary. The fetch implementation is stubbed.
 */
import {describe, expect, it} from 'vitest'
import {ApiError, BuilderOnboardingApi, type Host} from '../frontend/lib/api.js'

type StubCall = {url: string; method: string; headers: Record<string, string>}

function stubHost(handler: (call: StubCall) => {status: number; body: unknown}): {host: Host; calls: StubCall[]} {
  const calls: StubCall[] = []
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const call: StubCall = {url, method: init.method ?? 'GET', headers: (init.headers ?? {}) as Record<string, string>}
    calls.push(call)
    const result = handler(call)
    return {status: result.status, json: async () => result.body} as Response
  }) as typeof fetch
  return {host: {apiOrigin: 'https://api.example.test', getAccessToken: async () => 'stub-token', fetchImpl}, calls}
}

function ok<T>(data: T) {
  return {status: 200, body: {ok: true, data, meta: {requestId: 'req-test'}}}
}

describe('BuilderOnboardingApi', () => {
  it('unwraps the envelope and maps an ACTIVE board', async () => {
    const {host, calls} = stubHost(() => ok({programme: {state: 'ACTIVE'}, products: [], counts: {}}))
    const board = await new BuilderOnboardingApi(host).getBoard()
    expect(board.programmeState).toBe('ACTIVE')
    expect(calls[0]!.url).toBe('https://api.example.test/v1/developer/board')
    expect(calls[0]!.headers.Authorization).toBe('Bearer stub-token')
  })

  it('maps a null programme to NOT_ENROLLED', async () => {
    const {host} = stubHost(() => ok({programme: null, products: [], counts: {}}))
    const board = await new BuilderOnboardingApi(host).getBoard()
    expect(board.programme).toBeNull()
    expect(board.programmeState).toBe('NOT_ENROLLED')
  })

  it('passes through the server drafts summary', async () => {
    const summary = {total: 1, byStatus: {in_review: 1}, hasDraft: true, hasSubmitted: true, hasPublished: false}
    const draft = {draftId: 'd-1', moduleId: 'digital.modula.example', version: '1.0.0', status: 'in_review'}
    const {host, calls} = stubHost(() => ok({items: [draft], summary}))
    const result = await new BuilderOnboardingApi(host).listForgeDrafts()
    expect(result.drafts).toEqual([draft])
    expect(result.summary).toEqual(summary)
    expect(calls[0]!.url).toBe('https://api.example.test/v1/forge/drafts')
  })

  it('derives the summary from a bare drafts list', async () => {
    const draft = {draftId: 'd-1', moduleId: 'digital.modula.example', version: '1.0.0', status: 'published'}
    const {host} = stubHost(() => ok([draft]))
    const result = await new BuilderOnboardingApi(host).listForgeDrafts()
    expect(result.summary.hasDraft).toBe(true)
    expect(result.summary.hasSubmitted).toBe(true)
    expect(result.summary.hasPublished).toBe(true)
    expect(result.summary.total).toBe(1)
  })

  it('lists publishers from an items envelope', async () => {
    const publisher = {publisherId: 'pub-1', namespaces: [{namespace: 'digital.modula', status: 'verified'}]}
    const {host} = stubHost(() => ok({items: [publisher]}))
    expect(await new BuilderOnboardingApi(host).listPublishers()).toEqual([publisher])
  })
})
