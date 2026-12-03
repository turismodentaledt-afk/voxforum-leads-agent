import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---- Mock-e: cilësimet, lista e çregjistrimeve, loget, dhe klienti i Resend ----
const state: any = { settings: {}, suppressed: new Set<string>(), sent: [] as any[], logs: [] as any[], resendError: null as any }
vi.mock('@/lib/agent-settings', async (orig) => ({ ...(await orig<any>()), getAgentSettings: async () => state.settings }))
vi.mock('@/lib/suppression', () => ({ isSuppressed: async (e: string) => state.suppressed.has(e.toLowerCase()) }))
vi.mock('@/lib/email-log', () => ({ logEmail: async (x: any) => { state.logs.push(x) } }))
vi.mock('resend', () => ({
  Resend: class { emails = { send: async (m: any) => { if (state.resendError) throw new Error(state.resendError); state.sent.push(m); return { data: { id: 'x' } } } } },
}))

import { deliver, planDelivery } from '@/lib/mailer'

const base = { testMode: false, testModeEmail: 'test@me.com', stopAllAgents: false, stopAllSearch: false, stopAllEmails: false }

beforeEach(() => {
  state.settings = { ...base }; state.suppressed = new Set(); state.sent = []; state.logs = []; state.resendError = null
  process.env.RESEND_API_KEY = 'k'; process.env.AGENT_EMAIL_FROM = 'Agent <a@x.com>'; process.env.ADMIN_NOTIFICATION_EMAIL = 'admin@x.com'
})

describe('planDelivery (rregullat e TEST/LIVE/emergjencës)', () => {
  const kinds = ['security', 'transactional', 'bulk', 'third_party', 'admin'] as const
  it('LIVE: gjithçka dërgohet te marrësi i vërtetë', () => {
    for (const k of kinds) expect(planDelivery({ ...base }, k, 'real@c.com', 'admin@x.com')).toEqual({ action: 'send', to: 'real@c.com' })
  })
  it('TEST: bulk dhe third_party ridrejtohen te email-i i testit; transactional/security/admin jo', () => {
    const t = { ...base, testMode: true }
    expect(planDelivery(t, 'bulk', 'real@c.com', '')).toEqual({ action: 'redirect', to: 'test@me.com', original: 'real@c.com' })
    expect(planDelivery(t, 'third_party', 'real@c.com', '')).toMatchObject({ action: 'redirect', to: 'test@me.com' })
    expect(planDelivery(t, 'transactional', 'real@c.com', '').action).toBe('send')
    expect(planDelivery(t, 'security', 'real@c.com', '').action).toBe('send')
    expect(planDelivery(t, 'admin', 'admin@x.com', '').action).toBe('send')
  })
  it('TEST pa asnjë inbox testi: bllokon (kurrë nuk del te i vërteti)', () => {
    const t = { ...base, testMode: true, testModeEmail: '' }
    expect(planDelivery(t, 'bulk', 'real@c.com', '').action).toBe('block')
    expect(planDelivery(t, 'bulk', 'real@c.com', 'admin@x.com')).toMatchObject({ action: 'redirect', to: 'admin@x.com' })
  })
  it('Ndalo email-et: bllokon bulk/third_party/transactional, lejon security dhe admin', () => {
    const s = { ...base, stopAllEmails: true }
    for (const k of ['bulk', 'third_party', 'transactional'] as const) expect(planDelivery(s, k, 'a@b.com', '').action).toBe('block')
    expect(planDelivery(s, 'security', 'a@b.com', '').action).toBe('send')
    expect(planDelivery(s, 'admin', 'a@b.com', '').action).toBe('send')
  })
  it('Ndalo email-et ka përparësi mbi TEST (s’dërgon as te testi)', () => {
    expect(planDelivery({ ...base, testMode: true, stopAllEmails: true }, 'bulk', 'a@b.com', '').action).toBe('block')
  })
})

describe('deliver() — zbatim real përmes portës', () => {
  const msg = { kind: 'third_party' as const, to: 'Company@Biz.com', subject: 'Hello', html: '<p>hi</p>' }

  it('LIVE dërgon te marrësi', async () => {
    const r = await deliver(msg)
    expect(r.status).toBe('sent')
    expect(state.sent[0].to).toBe('Company@Biz.com')
  })
  it('TEST ridrejton dhe shton paralajmërim, pa prekur marrësin e vërtetë', async () => {
    state.settings.testMode = true
    const r = await deliver(msg)
    expect(r.status).toBe('redirected')
    expect(state.sent[0].to).toBe('test@me.com')
    expect(state.sent[0].subject).toContain('TEST')
    expect(state.sent[0].html).toContain('Company@Biz.com')
  })
  it('emergjenca bllokon dhe NUK thërret fare Resend', async () => {
    state.settings.stopAllEmails = true
    const r = await deliver(msg)
    expect(r.status).toBe('blocked')
    expect(state.sent).toHaveLength(0)
    expect(state.logs[0].status).toBe('failed')
  })
  it('adresa e çregjistruar nuk merr kurrë email nga palët e treta', async () => {
    state.suppressed.add('company@biz.com')
    expect((await deliver(msg)).status).toBe('blocked')
    expect(state.sent).toHaveLength(0)
    // por një email i llogarisë (transactional) te e njëjta adresë nuk bllokohet nga kjo listë
    expect((await deliver({ ...msg, kind: 'transactional' })).status).toBe('sent')
  })
  it('kthen "failed" (jo përjashtim) kur Resend dështon', async () => {
    state.resendError = 'domain is not verified'
    const r = await deliver(msg)
    expect(r.status).toBe('failed')
    expect(r.reason).toContain('domain')
  })
  it('pa konfigurim email-i: failed me arsye të qartë, pa thirrje', async () => {
    delete process.env.RESEND_API_KEY
    const r = await deliver(msg)
    expect(r.status).toBe('failed')
    expect(state.sent).toHaveLength(0)
  })
})
