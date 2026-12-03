import { NextRequest, NextResponse, after } from 'next/server'
import { prisma } from '@/lib/prisma'
import { findLeadsForParticipant } from '@/lib/lead-finder'
import { signLeadToken } from '@/lib/auth-token'
import {
  sendDailyLeadsEmail, sendNoResultsEmail, sendRenewalReminderEmail, sendAccessExpiredEmail, sendSponsorContractExpiredEmail,
} from '@/lib/resend'
import { delivered } from '@/lib/mailer'
import { checkNoFeedbackStreak, notifyAdmin } from '@/lib/notify'
import { getAgentSettings, canRunAgents, canSearch } from '@/lib/agent-settings'
import { sendJobSearchForStudent } from '@/lib/student-engine'
import { sendLeadFollowUps } from '@/lib/follow-up-engine'
import { localeOfParticipant, dict } from '@/lib/i18n'
import { resolveLocation } from '@/lib/geo'
import { appUrl } from '@/lib/urls'
import { explainError } from '@/lib/errors-human'

const LEADS_PER_DAY_MAX = 3

// ============================================================================
// CRON-I DITOR — i ndërtuar për planin HOBBY të Vercel:
//   • Hobby lejon vetëm NJË thirrje cron në ditë (±1 orë) dhe funksion maks. 300s.
//   • Prandaj: cron-i fillon zinxhirin; çdo thirrje përpunon sa mban në ~150s, pastaj thërret VETEN për grupin tjetër
//     (after() + fetch me sekret). Zinxhiri ndalon kur s'ka më klientë të pa-përpunuar sot, ose kur ndizet emergjenca.
//   • Çdo klient "merret" (claim) atomikisht NJË herë në ditë UTC → thirrjet e dyfishta/paralele s'krijojnë dublikime.
//   • Nëse zinxhiri ndërpritet, klientët e mbetur marrin radhën në cron-in e nesërm, ose adminin e rifillon me
//     butonin "Ekzekuto agjentin tani" (dashboard).
// ============================================================================
export const maxDuration = 300

const START_CUTOFF_MS = 150_000   // mos nis klient të ri pas kësaj kohe
const HARD_DEADLINE_MS = 250_000  // brenda një klienti, ndalo kërkimin me qetësi këtu (lë ~50s për email + chain)
const MAX_CHAIN_DEPTH = 60

function pendingWhere(startOfToday: Date) {
  return {
    status: 'active',
    OR: [{ lastDailyProcessedAt: null }, { lastDailyProcessedAt: { lt: startOfToday } }],
  }
}

export async function GET(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}` || !process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const depth = Math.max(0, Math.min(MAX_CHAIN_DEPTH, Number(req.nextUrl.searchParams.get('depth')) || 0))
  const startedAt = Date.now()

  const settings = await getAgentSettings()
  if (!canRunAgents(settings)) return NextResponse.json({ ok: true, skipped: 'stopAllAgents is active' })

  if (depth === 0) {
    await checkExpiredSponsors()
    await sendLeadFollowUps(settings).catch(() => null) // email-e të lehta; vetëm në thirrjen e parë të ditës
  }

  const startOfToday = new Date()
  startOfToday.setUTCHours(0, 0, 0, 0)
  const candidates = await prisma.trialParticipant.findMany({
    where: pendingWhere(startOfToday) as any,
    include: { serviceProfile: true },
    orderBy: { lastDailyProcessedAt: { sort: 'asc', nulls: 'first' } },
  })

  let processedNow = 0
  let stoppedBy: string | null = null

  for (const participant of candidates) {
    const live = await getAgentSettings() // rikontroll: emergjenca vlen edhe NDËRSA loop-i vazhdon
    if (!canRunAgents(live)) { stoppedBy = 'stopAllAgents'; break }
    if (Date.now() - startedAt > START_CUTOFF_MS) { stoppedBy = 'time'; break }

    const claim = await prisma.trialParticipant.updateMany({
      where: { id: participant.id, OR: [{ lastDailyProcessedAt: null }, { lastDailyProcessedAt: { lt: startOfToday } }] },
      data: { lastDailyProcessedAt: new Date() },
    })
    if (claim.count === 0) continue
    processedNow++

    const release = () => prisma.trialParticipant.update({ where: { id: participant.id }, data: { lastDailyProcessedAt: participant.lastDailyProcessedAt } }).catch(() => null)

    try {
      if (participant.participantType === 'student') {
        if (participant.jobSearchStoppedAt || !participant.serviceProfile?.location) continue
        if (!canSearch(live)) { await release(); continue }
        await sendJobSearchForStudent(participant, participant.serviceProfile, live)
        continue
      }

      const expired = await handleLifecycle(participant)
      if (expired) continue // qasja mbaroi: s'bëjmë më kërkim (gabim i mëparshëm: kërkonte edhe pas skadimit)
      if (!participant.serviceProfile?.location && !participant.serviceProfile?.countryCode) continue // ende s'ka vendosur ku të kërkojmë

      if (!canSearch(live)) { await release(); continue } // kërkimi i ndalur: klienti mbetet për më vonë sot
      const done = await runLeadSearch(participant, startedAt + HARD_DEADLINE_MS)
      if (done === 'retry-later') await release()
    } catch (err: any) {
      await notifyAdmin(participant.participantId, 'error', 'warning', `Gabim te ${participant.name}: ${explainError(String(err?.message || err)).title}`).catch(() => null)
    }
  }

  // ZINXHIRI: nëse mbetën klientë dhe sapo kemi punuar, thirr veten për grupin tjetër.
  let chained = false
  const pending = await prisma.trialParticipant.count({ where: pendingWhere(startOfToday) as any })
  if (pending > 0 && processedNow > 0 && depth < MAX_CHAIN_DEPTH && stoppedBy !== 'stopAllAgents') {
    chained = true
    after(() => kickNext(depth + 1))
  }

  return NextResponse.json({ ok: true, depth, processed: processedNow, pendingToday: pending, chained, stoppedBy, testMode: settings.testMode })
}

async function kickNext(depth: number) {
  const url = `${appUrl()}/api/cron/daily-leads?depth=${depth}`
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await fetch(url, { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` }, signal: AbortSignal.timeout(6000) })
      return
    } catch (e: any) {
      // Timeout/abort = kërkesa u dërgua dhe thirrja e re po punon (s'e presim); mos provo sërish (do dyfishonte zinxhirin).
      if (e?.name === 'TimeoutError' || e?.name === 'AbortError') return
      await new Promise((r) => setTimeout(r, 800))
    }
  }
}

async function checkExpiredSponsors() {
  const expired = await prisma.sponsorAccount.findMany({ where: { active: true, contractEndsAt: { lt: new Date() } } })
  for (const sponsor of expired) {
    await prisma.sponsorAccount.update({ where: { id: sponsor.id }, data: { active: false } })
    await sendSponsorContractExpiredEmail(sponsor.companyName, sponsor.contactEmail)
  }
}

// ---------------------------------------------------------------------------------------------------------------------
async function runLeadSearch(participant: any, deadline: number): Promise<'done' | 'retry-later'> {
  const profile = participant.serviceProfile
  const locale = localeOfParticipant(participant)
  const d = dict(locale)

  const run = await prisma.agentRun.create({ data: { sourceType: 'PARTICIPANT_TRANSCRIPT', participantId: participant.participantId, status: 'RUNNING' } })
  const startedAt = Date.now()
  const finish = (data: Record<string, unknown>) =>
    prisma.agentRun.update({ where: { id: run.id }, data: { finishedAt: new Date(), durationMs: Date.now() - startedAt, ...data } as any })

  try {
    // True nëse admini shtypi "Stop" te ky run, ose ndizet emergjenca globale.
    const shouldStop = async () => {
      const [freshRun, s] = await Promise.all([
        prisma.agentRun.findUnique({ where: { id: run.id }, select: { cancelRequested: true } }),
        getAgentSettings(),
      ])
      return !!freshRun?.cancelRequested || !canSearch(s)
    }

    const result = await findLeadsForParticipant({
      runId: run.id, participantId: participant.participantId, profile, locale, maxLeads: LEADS_PER_DAY_MAX, deadline, shouldStop,
    })
    const s = result.stats
    const rejectedCount = s.prefiltered + s.unreachable + s.lowFit + s.competitors + s.notBusiness + s.noContact
    const found = result.leads
    const baseStats = { ...s, notes: result.notes, deadlineReached: result.deadlineReached, location: resolveLocation(profile).searchName, language: locale }
    const base = { searchQueries: result.queries, resultsCount: result.totalResults, uniqueCandidates: s.aiEvaluated, rejectedCount }

    // Gabim që ndaloi kërkimin (kuota/çelësi) — FAILED me shkak të qartë, JO "s'u gjet asgjë".
    if (result.searchError) {
      await finish({ ...base, status: 'FAILED', qualifiedCount: 0, error: `${result.searchError.kind}: ${result.searchError.message}`, stats: baseStats })
      await notifyAdmin(participant.participantId, 'error', 'critical', explainError(result.searchError.message).title)
      return 'retry-later'
    }
    if (result.aiUnavailable) {
      await finish({ ...base, status: 'FAILED', qualifiedCount: 0, error: result.error || 'AI qualification unavailable', stats: baseStats })
      return 'retry-later'
    }

    // Buxheti i kohës mbaroi pa asnjë rezultat -> rifillo klientin në thirrjen e radhës (kandidatët e vlerësuar ruhen, s'rifillon nga zero).
    if (result.deadlineReached && found.length === 0) {
      await finish({ ...base, status: 'CANCELLED', qualifiedCount: 0, error: 'time budget', stats: baseStats })
      return 'retry-later'
    }
    // Ndalim nga admini ("Stop") ose nga emergjenca -> CANCELLED.
    if (!result.deadlineReached && (await shouldStop())) {
      await finish({ ...base, status: 'CANCELLED', qualifiedCount: 0, stats: baseStats })
      return 'retry-later'
    }

    if (found.length === 0) {
      const recent = await prisma.lead.count({ where: { participantId: participant.participantId, sentAt: { gte: new Date(Date.now() - 3 * 86_400_000) } } })
      if (recent === 0) {
        const industry = result.localTerms[profile.targetIndustries[0]] || profile.targetIndustries[0] || ''
        await sendNoResultsEmail({ to: participant.email, name: participant.name, locale, industry, location: resolveLocation(profile).searchName })
      }
      await finish({ ...base, status: 'COMPLETED', qualifiedCount: 0, emailsSent: 0, stats: baseStats })
      return 'done'
    }

    await prisma.lead.createMany({ data: found.map((l) => ({ ...l, participantId: participant.participantId })) })

    const app = appUrl()
    const leadsForEmail = await Promise.all(found.map(async (l) => {
      const token = await signLeadToken(l.id)
      return {
        ...l,
        industryMatched: result.localTerms[l.industryMatched] || l.industryMatched, // etiketa në gjuhën e klientit
        feedbackUrl: `${app}/feedback?t=${token}`,
        agentContactUrl: `${app}/agent-contact?t=${token}`,
      }
    }))

    // Porta e email-eve vendos vetë: LIVE -> klienti | TEST -> email-i i testit | emergjencë -> bllokim (lead-et mbeten të ruajtura).
    const mail = await sendDailyLeadsEmail({ to: participant.email, name: participant.name, locale, leads: leadsForEmail })
    await checkNoFeedbackStreak(participant.participantId)

    await finish({
      ...base, status: 'COMPLETED', qualifiedCount: found.length, emailsSent: delivered(mail) ? 1 : 0,
      stats: { ...baseStats, email: { status: mail.status, reason: mail.reason ?? null, to: mail.deliveredTo ?? null } },
    })
    void d
    return 'done'
  } catch (err: any) {
    await finish({ status: 'FAILED', error: String(err?.message || err) })
    return 'retry-later'
  }
}

// Kujtesat e rinovimit/skadimit. Kthen true nëse qasja skadoi tani (atëherë s'bëhet kërkim).
async function handleLifecycle(participant: any): Promise<boolean> {
  const daysLeft = Math.ceil((participant.trialEndsAt.getTime() - Date.now()) / 86_400_000)
  if (daysLeft > 60) return false // pa afat (sponsorë) ose larg nga mbarimi

  const locale = localeOfParticipant(participant)
  const isPaid = participant.source === 'direct' || (await prisma.payment.count({ where: { participantId: participant.participantId } })) > 0
  const reminderDays = isPaid ? [30, 7, 1] : [5, 3]

  if (reminderDays.includes(daysLeft)) {
    await sendRenewalReminderEmail({ to: participant.email, name: participant.name, locale, daysLeft, stats: await getStats(participant.participantId) })
    await notifyAdmin(participant.participantId, 'trial_ending_soon', 'warning', `${participant.name}: qasja mbaron pas ${daysLeft} ditësh.`)
  }

  if (daysLeft <= 0 && participant.status === 'active') {
    await sendAccessExpiredEmail({ to: participant.email, name: participant.name, locale, stats: await getStats(participant.participantId) })
    await prisma.trialParticipant.update({ where: { id: participant.id }, data: { status: 'expired' } })
    return true
  }
  return false
}

async function getStats(participantId: string) {
  const leads = await prisma.lead.findMany({ where: { participantId }, include: { feedback: true } })
  return {
    totalLeads: leads.length,
    converted: leads.filter((l: { feedback: { outcome: string } | null }) => l.feedback?.outcome === 'converted').length,
  }
}
