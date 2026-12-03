import { describe, it, expect, vi, beforeEach } from 'vitest'

const S: any = { searchCalls: [] as any[], searchImpl: null as any, results: {} as Record<string, any>, saved: [] as any[], translateCalls: 0 }

vi.mock('@/lib/prisma', () => ({
  prisma: {
    lead: { findMany: async () => [] },
    candidateEvaluation: { findMany: async () => [], upsert: async (x: any) => { S.saved.push(x.create); return x } },
    searchLog: { create: async () => ({}) },
    serviceProfile: { update: async () => ({}) },
  },
}))
vi.mock('@/lib/learning-engine', () => ({ getSearchableIndustries: async (_id: string, _s: string, inds: string[]) => inds.map((industry) => ({ industry })) }))
vi.mock('@/lib/groq', () => ({
  isObviouslyNotACompany: (n: string) => /news|directory/i.test(n),
  translateIndustries: async (inds: string[]) => { S.translateCalls++; return Object.fromEntries(inds.map((i) => [i, `${i}-DE`])) },
}))
vi.mock('@/lib/serpapi', () => {
  class SerpApiError extends Error { constructor(m: string, public kind: string) { super(m) } }
  return {
    SerpApiError,
    searchCompaniesDetailed: async (term: string, loc: any) => { S.searchCalls.push({ term, loc }); return S.searchImpl(term, loc) },
  }
})
vi.mock('@/lib/contact-scraper', () => ({
  isPersonalStyleEmail: () => false,
  fetchHomepageSnapshot: async () => ({ reachable: true, title: 't', description: 'd', text: 'we do things' }),
  fetchContactPageText: async (site: string, name: string) => ({ businessName: name, rawEmails: S.results[site]?.emails ?? [`info@${site}`], rawPhones: [] }),
}))
vi.mock('@/lib/lead-qualifier', () => {
  class QualifierUnavailableError extends Error {}
  return {
    QualifierUnavailableError,
    qualifyCandidates: async (seller: any, cands: any[]) => {
      S.sellerCtx = seller
      return { aiCalls: 1, results: cands.map((c) => ({ id: c.id, ...(S.results[c.website]?.q ?? { score: 80, isCompetitor: false, isRealBusiness: true, need: 'needs it', angle: 'angle text' }) })) }
    },
  }
})

import { findLeadsForParticipant } from '@/lib/lead-finder'
import { SerpApiError } from '@/lib/serpapi'

const profile = { serviceSummary: 'accounting', targetIndustries: ['restaurants'], countryCode: 'DE', city: 'Berlin', location: 'Berlin, Germany', idealCustomer: 'small restaurants', avoidTypes: ['accounting firms'], industriesLocal: null as any }
const args = (o: any = {}) => ({ runId: 'r1', participantId: 'p1', profile, locale: 'de' as const, maxLeads: 3, shouldStop: async () => false, ...o })

beforeEach(() => { S.searchCalls = []; S.results = {}; S.saved = []; S.translateCalls = 0; S.sellerCtx = null })

describe('findLeadsForParticipant', () => {
  it('kërkon me vendndodhjen e saktë, termin e përkthyer dhe gjuhën e klientit', async () => {
    S.searchImpl = async () => ({ results: [{ name: 'Cafe A', website: 'cafea.de', category: 'Cafe' }], notes: [] })
    const r = await findLeadsForParticipant(args())
    expect(S.searchCalls[0].term).toBe('restaurants-DE')
    expect(S.searchCalls[0].loc).toMatchObject({ searchName: 'Berlin, Germany', gl: 'de', hl: 'de' })
    expect(S.translateCalls).toBe(1)
    expect(S.sellerCtx.language).toMatch(/German/)
    expect(r.leads).toHaveLength(1)
    expect(r.leads[0]).toMatchObject({ confidence: 80, industryMatched: 'restaurants', reasonMatched: 'angle text' })
    expect(r.localTerms.restaurants).toBe('restaurants-DE')
  })

  it('refuzon konkurrentët (kategori), jo-bizneset, rezultatet me score të ulët; pranon vetëm të mirat', async () => {
    S.searchImpl = async () => ({ results: [
      { name: 'Muster Accounting Firm', website: 'acc.de', category: 'Accounting firm' },
      { name: 'Berlin News', website: 'news.de', category: 'Media' },
      { name: 'Bistro Low', website: 'low.de', category: 'Restaurant' },
      { name: 'Bistro Good', website: 'good.de', category: 'Restaurant' },
    ], notes: [] })
    S.results['low.de'] = { q: { score: 40, isCompetitor: false, isRealBusiness: true, need: 'weak', angle: '' } }
    const r = await findLeadsForParticipant(args())
    expect(r.leads.map((l) => l.website)).toEqual(['good.de'])
    expect(r.stats).toMatchObject({ competitors: 1, notBusiness: 1, lowFit: 1, accepted: 1 })
    const verdicts = Object.fromEntries(S.saved.map((e: any) => [e.website, e.verdict]))
    expect(verdicts).toMatchObject({ 'acc.de': 'competitor', 'news.de': 'not_a_business', 'low.de': 'low_fit', 'good.de': 'accepted' })
  })

  it('kuota e SerpApi e ndalon kërkimin dhe raportohet si gabim (jo "0 rezultate")', async () => {
    S.searchImpl = async () => { throw new SerpApiError('Your account has run out of searches.', 'quota') }
    const r = await findLeadsForParticipant(args({ profile: { ...profile, targetIndustries: ['a', 'b', 'c'] } }))
    expect(r.searchError).toMatchObject({ kind: 'quota' })
    expect(S.searchCalls).toHaveLength(1) // s'provon industritë e tjera
    expect(r.leads).toHaveLength(0)
  })

  it('afati i kohës ndalon me qetësi dhe e shënon deadlineReached', async () => {
    S.searchImpl = async () => ({ results: [], notes: [] })
    const r = await findLeadsForParticipant(args({ deadline: Date.now() - 1 }))
    expect(r.deadlineReached).toBe(true)
    expect(S.searchCalls).toHaveLength(0)
  })

  it('emergjenca (shouldStop) ndalon para kërkimit të parë', async () => {
    S.searchImpl = async () => ({ results: [], notes: [] })
    const r = await findLeadsForParticipant(args({ shouldStop: async () => true }))
    expect(S.searchCalls).toHaveLength(0)
    expect(r.leads).toHaveLength(0)
  })

  it('kalon shënimet e qytetit të panjohur te diagnostika', async () => {
    S.searchImpl = async () => ({ results: [], notes: ['Qyteti "Xyz" nuk u njoh nga Google; kërkimi u bë në nivel vendi (Germany).'] })
    const r = await findLeadsForParticipant(args())
    expect(r.notes[0]).toMatch(/nuk u njoh/)
  })

  it('mban vetëm 3 lead-e maksimumi, sipas score-it', async () => {
    S.searchImpl = async () => ({ results: ['a', 'b', 'c', 'd', 'e'].map((x, i) => ({ name: `B${x}`, website: `${x}.de`, category: 'Restaurant', _i: i })), notes: [] })
    ;['a', 'b', 'c', 'd', 'e'].forEach((x, i) => { S.results[`${x}.de`] = { q: { score: 70 + i * 5, isCompetitor: false, isRealBusiness: true, need: 'n', angle: 'a' } } })
    const r = await findLeadsForParticipant(args())
    expect(r.leads).toHaveLength(3)
    expect(r.leads.map((l) => l.confidence)).toEqual([90, 85, 80])
  })
})
