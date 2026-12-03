import { describe, it, expect, vi } from 'vitest'
import {
  verifyLeadToken, signLeadToken, signCustomerSession, verifyCustomerSession,
  signResetToken, verifyResetToken, signToken, verifyToken, isValidAdminSecret,
} from '@/lib/auth-token'

describe('tokens', () => {
  it('round-trips and is bound to its kind', async () => {
    const t = await signLeadToken('lead-1')
    expect(await verifyLeadToken(t)).toBe('lead-1')
    expect(await verifyCustomerSession(t)).toBeNull()
  })
  it('rejects tampered payloads and garbage', async () => {
    const parts = (await signLeadToken('lead-1')).split('.')
    parts[1] = Buffer.from('admin').toString('base64url')
    expect(await verifyLeadToken(parts.join('.'))).toBeNull()
    expect(await verifyLeadToken('nonsense')).toBeNull()
    expect(await verifyLeadToken(undefined)).toBeNull()
  })
  it('expires', async () => {
    vi.useFakeTimers()
    const t = await signToken('l', 'x', 60)
    expect(await verifyToken('l', t)).toBe('x')
    vi.advanceTimersByTime(61_000)
    expect(await verifyToken('l', t)).toBeNull()
    vi.useRealTimers()
  })
  it('session and reset tokens carry the password fingerprint', async () => {
    const s = await verifyCustomerSession(await signCustomerSession('p1', 'fp123'))
    expect(s).toEqual({ participantId: 'p1', fp: 'fp123' })
    expect(await verifyCustomerSession(await signResetToken('p1', 'fp123'))).toBeNull() // kind mismatch
    expect((await verifyResetToken(await signResetToken('p1', 'fp9')))?.fp).toBe('fp9')
  })
  it('lead tokens work', async () => {
    expect(await verifyLeadToken(await signLeadToken('lead-9'))).toBe('lead-9')
  })
  it('admin secret rejects empty values', () => {
    process.env.ADMIN_DASHBOARD_SECRET = ''
    expect(isValidAdminSecret('')).toBe(false)
    process.env.ADMIN_DASHBOARD_SECRET = 'abc'
    expect(isValidAdminSecret('abc')).toBe(true)
    expect(isValidAdminSecret('abd')).toBe(false)
  })
})
