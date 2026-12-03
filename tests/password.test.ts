import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword, validatePassword, passwordFingerprint } from '@/lib/password'

describe('passwords', () => {
  it('hashes with salt and verifies', async () => {
    const h = await hashPassword('Correct-Horse-9')
    expect(h.startsWith('scrypt$')).toBe(true)
    expect(h).not.toBe(await hashPassword('Correct-Horse-9'))
    expect(await verifyPassword('Correct-Horse-9', h)).toBe(true)
    expect(await verifyPassword('correct-horse-9', h)).toBe(false)
  })
  it('never throws on missing/garbage hashes', async () => {
    expect(await verifyPassword('x', null)).toBe(false)
    expect(await verifyPassword('x', 'garbage')).toBe(false)
  })
  it('enforces the policy', () => {
    expect(validatePassword('short')).not.toBeNull()
    expect(validatePassword('Password123')).not.toBeNull()
    expect(validatePassword('johnsmith-2026!', 'johnsmith@x.com')).not.toBeNull()
    expect(validatePassword('Tr1cky-Phrase-77', 'a@b.com')).toBeNull()
  })
  it('fingerprint changes with the hash', async () => {
    expect(passwordFingerprint(await hashPassword('Aaaaaaaaaa-1'))).not.toBe(passwordFingerprint(await hashPassword('Bbbbbbbbbb-2')))
  })
})
