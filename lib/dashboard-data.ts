import { prisma } from './prisma'
import { stripSecrets } from './strip-secrets'
import { resolveLocation } from './geo'
import { localeOfParticipant } from './i18n'
import { getAgentSettings } from './agent-settings'
import { getPricingSettings } from './pricing'
import { getBillingSettings } from './billing-settings'
import { getConfigIssues } from './config-check'
import { presentRun } from './runs-view'

// Lista e klientëve për dashboard — E LEHTË: pa tekstet e lead-eve (ngarkohen kur hapet një klient). Statistikat llogariten nga fusha minimale.
export async function loadCustomers() {
  const [participants, leadRows] = await Promise.all([
    prisma.trialParticipant.findMany({ include: { serviceProfile: true }, orderBy: { trialStartedAt: 'desc' } }),
    prisma.lead.findMany({
      where: { participantId: { not: null } },
      select: { participantId: true, confidence: true, agentContactRequested: true, replyClassification: true, sentAt: true, feedback: { select: { outcome: true } } },
    }),
  ])
  const by = new Map<string, { total: number; converted: number; positive: number; contacted: number; scoreSum: number; scored: number; last: Date | null }>()
  for (const l of leadRows) {
    const id = l.participantId as string
    const s = by.get(id) ?? { total: 0, converted: 0, positive: 0, contacted: 0, scoreSum: 0, scored: 0, last: null }
    s.total++
    if (l.feedback?.outcome === 'converted') s.converted++
    if (l.replyClassification === 'positive') s.positive++
    if (l.agentContactRequested) s.contacted++
    if (l.confidence != null) { s.scoreSum += l.confidence; s.scored++ }
    if (!s.last || l.sentAt > s.last) s.last = l.sentAt
    by.set(id, s)
  }
  return participants.map((p) => {
    const s = by.get(p.participantId)
    const loc = p.serviceProfile ? resolveLocation(p.serviceProfile) : null
    return {
      ...stripSecrets(p),
      language: localeOfParticipant(p),
      place: loc?.searchName || '',
      stats: {
        totalLeads: s?.total ?? 0, converted: s?.converted ?? 0, positive: s?.positive ?? 0, contacted: s?.contacted ?? 0,
        avgScore: s && s.scored ? Math.round(s.scoreSum / s.scored) : null, lastLeadAt: s?.last ?? null,
      },
    }
  })
}

export async function loadCustomerLeads(participantId: string) {
  return prisma.lead.findMany({
    where: { participantId }, orderBy: { sentAt: 'desc' }, take: 100,
    include: { feedback: { select: { outcome: true } } },
  })
}

// Gjithçka që i duhet dashboard-it në një thirrje (faqja fillestare + rifreskimi periodik).
export async function loadSnapshot() {
  const startOfToday = new Date(); startOfToday.setUTCHours(0, 0, 0, 0)
  const [customers, notifications, settings, sponsors, auditLog, pricing, billing, invoices, configIssues, promoCodes, payments, runsRaw, pendingToday] = await Promise.all([
    loadCustomers(),
    prisma.adminNotification.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
    getAgentSettings(),
    prisma.sponsorAccount.findMany({ orderBy: { addedByAdminAt: 'desc' }, include: { leads: { include: { feedback: true }, orderBy: { sentAt: 'desc' }, take: 15 }, _count: { select: { leads: true } } } }),
    prisma.adminActionLog.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
    getPricingSettings(),
    getBillingSettings(),
    prisma.invoice.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
    getConfigIssues(),
    prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.payment.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
    prisma.agentRun.findMany({
      orderBy: { startedAt: 'desc' }, take: 40,
      include: { sponsor: { select: { companyName: true } }, participant: { select: { name: true } }, searches: { orderBy: { createdAt: 'desc' } } },
    }),
    prisma.trialParticipant.count({ where: { status: 'active', OR: [{ lastDailyProcessedAt: null }, { lastDailyProcessedAt: { lt: startOfToday } }] } }),
  ])
  return { customers, notifications, settings, sponsors, auditLog, pricing, billing, invoices, configIssues, promoCodes, payments, runs: runsRaw.map(presentRun), pendingToday }
}
