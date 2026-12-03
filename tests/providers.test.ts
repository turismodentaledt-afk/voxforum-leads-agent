import { describe, it, expect, afterEach } from 'vitest'
import { getCardProvider, cardPaymentsEnabled } from '@/lib/providers'

const keys = ['PAYMENT_PROVIDER', 'POK_BASE_URL', 'POK_KEY_ID', 'POK_KEY_SECRET', 'ALLOW_MOCK_PAYMENTS']
afterEach(() => { for (const k of keys) delete process.env[k] })

describe('card provider selection', () => {
  it('is off by default (bank only)', () => {
    expect(getCardProvider()).toBeNull()
    expect(cardPaymentsEnabled()).toBe(false)
  })
  it('pok needs its credentials', () => {
    process.env.PAYMENT_PROVIDER = 'pok'
    expect(getCardProvider()).toBeNull()
    process.env.POK_BASE_URL = 'https://x'; process.env.POK_KEY_ID = 'a'; process.env.POK_KEY_SECRET = 'b'
    expect(getCardProvider()?.id).toBe('pok')
  })
  it('mock works outside production', () => {
    process.env.PAYMENT_PROVIDER = 'mock'
    expect(getCardProvider()?.id).toBe('mock')
  })
})
