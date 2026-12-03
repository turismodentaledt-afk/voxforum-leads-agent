import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---- DB në memorje (vetëm ç'përdor lib/billing.ts) ----
const db: any = {}
function reset() {
  db.participants = { p1: { participantId: 'p1', name: 'Ana', email: 'ana@x.com', status: 'pending_payment', trialEndsAt: new Date(), signupPriceEur: null } }
  db.payments = []
  db.invoices = {
    i1: { id: 'i1', number: 'INV-2026-0001', participantId: 'p1', status: 'issued', months: 12, grossCents: 60000, promoCode: null },
    i2: { id: 'i2', number: 'INV-2026-0002', participantId: 'p1', status: 'issued', months: 6, grossCents: 30000, promoCode: null },
  }
}
vi.mock('@/lib/prisma', () => ({
  prisma: {
    payment: {
      findUnique: async ({ where }: any) => db.payments.find((x: any) => x.reference === where.reference) ?? null,
      create: async ({ data }: any) => { db.payments.push(data); return data },
      count: async () => db.payments.length,
    },
    trialParticipant: {
      findUnique: async ({ where }: any) => db.participants[where.participantId] ?? null,
      update: async ({ where, data }: any) => Object.assign(db.participants[where.participantId], data),
    },
    subscription: { upsert: async () => ({}) },
    invoice: {
      findUnique: async ({ where }: any) => where.id ? db.invoices[where.id] ?? null : Object.values(db.invoices).find((x: any) => x.number === where.number) ?? null,
      update: async ({ where, data }: any) => Object.assign(db.invoices[where.id], data),
    },
    promoCode: { updateMany: async () => ({}) },
    $transaction: async (ops: any[]) => Promise.all(ops),
  },
}))
vi.mock('@/lib/agent-settings', () => ({ getAgentSettings: async () => ({ stopAllEmails: true }) }))
vi.mock('@/lib/notify', () => ({ notifyAdmin: vi.fn(async () => {}) }))
vi.mock('@/lib/audit', () => ({ logAdminAction: vi.fn(async () => {}) }))
vi.mock('@/lib/email-log', () => ({ logEmail: vi.fn(async () => {}) }))
vi.mock('@/lib/resend', () => ({ sendAccessActivatedEmail: vi.fn(async () => {}) }))
vi.mock('@/lib/invoices', () => ({ renderDocuments: vi.fn(), b64: vi.fn() }))

import { completeInvoicePayment, activateAccess } from '@/lib/billing'
import { notifyAdmin } from '@/lib/notify'

beforeEach(() => { reset(); vi.clearAllMocks() })

describe('completeInvoicePayment', () => {
  it('activates the chosen period and marks the invoice paid', async () => {
    const r = await completeInvoicePayment({ invoiceNumber: 'INV-2026-0001', provider: 'pok', externalId: 'ord_1', paidCents: 60000 })
    expect(r.ok).toBe(true)
    expect(db.participants.p1.status).toBe('active')
    expect(db.invoices.i1.status).toBe('paid')
    expect(db.payments).toHaveLength(1)
    expect(db.payments[0]).toMatchObject({ months: 12, amountEur: 600, provider: 'pok', invoiceId: 'i1' })
    const days = (db.participants.p1.trialEndsAt.getTime() - Date.now()) / 86_400_000
    expect(days).toBeGreaterThan(364)
    expect(days).toBeLessThan(367)
  })
  it('respects a 6-month period', async () => {
    await completeInvoicePayment({ invoiceId: 'i2', provider: 'manual', externalId: 'm1' })
    const days = (db.participants.p1.trialEndsAt.getTime() - Date.now()) / 86_400_000
    expect(days).toBeGreaterThan(180)
    expect(days).toBeLessThan(185)
  })
  it('is idempotent for repeated webhooks', async () => {
    await completeInvoicePayment({ invoiceNumber: 'INV-2026-0001', provider: 'pok', externalId: 'ord_1', paidCents: 60000 })
    const end1 = db.participants.p1.trialEndsAt.getTime()
    const again = await completeInvoicePayment({ invoiceNumber: 'INV-2026-0001', provider: 'pok', externalId: 'ord_1', paidCents: 60000 })
    expect(again.ok).toBe(true)
    expect(db.payments).toHaveLength(1)
    expect(db.participants.p1.trialEndsAt.getTime()).toBe(end1)
  })
  it('refuses an underpayment and alerts the admin', async () => {
    const r = await completeInvoicePayment({ invoiceNumber: 'INV-2026-0001', provider: 'pok', externalId: 'ord_2', paidCents: 50000 })
    expect(r).toEqual({ ok: false, reason: 'amount mismatch' })
    expect(db.participants.p1.status).toBe('pending_payment')
    expect(notifyAdmin).toHaveBeenCalled()
  })
  it('refuses void or unknown invoices', async () => {
    db.invoices.i1.status = 'void'
    expect((await completeInvoicePayment({ invoiceId: 'i1', provider: 'manual', externalId: 'x' })).ok).toBe(false)
    expect((await completeInvoicePayment({ invoiceNumber: 'NOPE', provider: 'manual', externalId: 'x' })).ok).toBe(false)
  })
})

describe('activateAccess renewal', () => {
  it('stacks the new period after the current end (no lost days)', async () => {
    const future = new Date(Date.now() + 100 * 86_400_000)
    db.participants.p1.status = 'active'
    db.participants.p1.trialEndsAt = future
    const r = await activateAccess({ participantId: 'p1', amountEur: 600, provider: 'manual', reference: 'r1', months: 12 })
    expect(r.renewal).toBe(false) // pagesa e parë e regjistruar
    const extra = (db.participants.p1.trialEndsAt.getTime() - future.getTime()) / 86_400_000
    expect(extra).toBeGreaterThan(364)
  })
})
