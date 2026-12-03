import { NextRequest, NextResponse, after } from 'next/server'
import { prisma } from '@/lib/prisma'
import { runSponsorLeadGeneration } from '@/lib/sponsor-engine'
import { getAgentSettings, canRunAgents } from '@/lib/agent-settings'
import { appUrl } from '@/lib/urls'

export const maxDuration = 300

const BUDGET_MS = 150_000
const MAX_DEPTH = 30

// I PAVARUR nga cron-i i klientëve. Për Hobby: një thirrje në ditë; çdo sponsor përpunohet NJË herë në ditë (kontrollohet nga AgentRun),
// buxhet kohe 150s, dhe nëse mbeten sponsorë thërret veten (zinxhir) — njësoj si daily-leads.
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const depth = Math.min(MAX_DEPTH, Number(req.nextUrl.searchParams.get('depth')) || 0)
  const startedAt = Date.now()
  const settings = await getAgentSettings()
  if (!canRunAgents(settings)) return NextResponse.json({ ok: true, skipped: 'stopAllAgents is active' })

  const startOfToday = new Date(); startOfToday.setUTCHours(0, 0, 0, 0)
  const todo = async () => {
    const sponsors = await prisma.sponsorAccount.findMany({ where: { active: true, agentEnabled: true, hasLeadsIncluded: true } })
    const ran = await prisma.agentRun.findMany({ where: { sourceType: 'SPONSOR_DAILY', startedAt: { gte: startOfToday } }, select: { sponsorId: true } })
    const done = new Set(ran.map((r: { sponsorId: string | null }) => r.sponsorId))
    return sponsors.filter((s: { id: string }) => !done.has(s.id))
  }

  let processed = 0
  for (const sponsor of await todo()) {
    if (Date.now() - startedAt > BUDGET_MS) break
    if (!canRunAgents(await getAgentSettings())) break
    await runSponsorLeadGeneration(sponsor.id)
    processed++
  }

  const remaining = (await todo()).length
  if (remaining > 0 && processed > 0 && depth < MAX_DEPTH) {
    after(async () => {
      try { await fetch(`${appUrl()}/api/cron/sponsor-leads?depth=${depth + 1}`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` }, signal: AbortSignal.timeout(6000) }) } catch { /* po punon */ }
    })
  }
  return NextResponse.json({ ok: true, processed, remaining })
}
