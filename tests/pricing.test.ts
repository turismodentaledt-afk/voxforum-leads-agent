import { describe, it, expect, vi, beforeEach } from 'vitest'

const state: any = { settings: {}, codes: {} as Record<string, any> }
vi.mock('@/lib/prisma', () => ({
  prisma: {
    pricingSettings: { upsert: async () => state.settings },
    promoCode: { findUnique: async ({ where }: any) => state.codes[where.code] ?? null },
  },
}))
import { resolvePrice } from '@/lib/pricing'

beforeEach(() => {
  state.settings = { standardPriceEur: 600, promoPriceEur: null, promoActive: false, promoLabel: null, promoEndsAt: null }
  state.codes = {}
})

describe('resolvePrice', () => {
  it('standard', async () => expect((await resolvePrice()).priceEur).toBe(600))
  it('active promo', async () => {
    state.settings = { ...state.settings, promoActive: true, promoPriceEur: 500, promoLabel: 'Black Friday' }
    const q = await resolvePrice()
    expect(q).toMatchObject({ priceEur: 500, kind: 'promo', label: 'Black Friday' })
  })
  it('expired promo falls back', async () => {
    state.settings = { ...state.settings, promoActive: true, promoPriceEur: 500, promoEndsAt: new Date(Date.now() - 1000) }
    expect((await resolvePrice()).priceEur).toBe(600)
  })
  it('promo above standard is ignored', async () => {
    state.settings = { ...state.settings, promoActive: true, promoPriceEur: 700 }
    expect((await resolvePrice()).priceEur).toBe(600)
  })
  it('valid code (case-insensitive) wins when cheaper', async () => {
    state.codes.FRIEND400 = { code: 'FRIEND400', priceEur: 400, active: true, uses: 0, maxUses: 2, expiresAt: null }
    const q = await resolvePrice(' friend400 ')
    expect(q).toMatchObject({ priceEur: 400, kind: 'code', promoCode: 'FRIEND400' })
  })
  it('rejects used-up, expired, disabled and unknown codes', async () => {
    state.codes.FULL = { code: 'FULL', priceEur: 300, active: true, uses: 2, maxUses: 2, expiresAt: null }
    state.codes.OLD = { code: 'OLD', priceEur: 300, active: true, uses: 0, maxUses: null, expiresAt: new Date(Date.now() - 1000) }
    state.codes.OFF = { code: 'OFF', priceEur: 300, active: false, uses: 0, maxUses: null, expiresAt: null }
    for (const c of ['FULL', 'OLD', 'OFF', 'NOPE']) {
      const q = await resolvePrice(c)
      expect(q.priceEur).toBe(600)
      expect(q.codeError).toBeTruthy()
    }
  })
})
