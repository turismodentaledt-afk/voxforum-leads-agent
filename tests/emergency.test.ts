import { describe, it, expect } from 'vitest'
import { canRunAgents, canSearch, canSendEmails } from '@/lib/agent-settings'

const f = (o: Partial<Record<string, boolean>> = {}) => ({ testMode: false, stopAllAgents: false, stopAllSearch: false, stopAllEmails: false, ...o }) as any

describe('butonat e emergjencës', () => {
  it('normalisht gjithçka lejohet', () => {
    expect(canRunAgents(f())).toBe(true); expect(canSearch(f())).toBe(true); expect(canSendEmails(f())).toBe(true)
  })
  it('Ndalo agjentët: s’punon asgjë (as kërkim)', () => {
    const s = f({ stopAllAgents: true })
    expect(canRunAgents(s)).toBe(false); expect(canSearch(s)).toBe(false); expect(canSendEmails(s)).toBe(true)
  })
  it('Ndalo kërkimin: agjentët mund të ekzistojnë por s’kërkojnë; email-et lejohen', () => {
    const s = f({ stopAllSearch: true })
    expect(canRunAgents(s)).toBe(true); expect(canSearch(s)).toBe(false); expect(canSendEmails(s)).toBe(true)
  })
  it('Ndalo email-et: vetëm email-et', () => {
    const s = f({ stopAllEmails: true })
    expect(canRunAgents(s)).toBe(true); expect(canSearch(s)).toBe(true); expect(canSendEmails(s)).toBe(false)
  })
})
