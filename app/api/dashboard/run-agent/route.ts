import { NextResponse, after } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAgentSettings, canRunAgents } from '@/lib/agent-settings'
import { appUrl } from '@/lib/urls'
import { logAdminAction } from '@/lib/audit'

export const maxDuration = 60

// "Ekzekuto agjentin tani": fillon (ose vazhdon) zinxhirin e kërkimit për klientët e pa-përpunuar sot.
// E nevojshme në planin Hobby (cron-i vjen vetëm 1 herë në ditë) kur zinxhiri ndërpritet ose kur do të testosh.
export async function POST() {
  const settings = await getAgentSettings()
  if (!canRunAgents(settings)) return NextResponse.json({ error: 'Agjentët janë të ndalur (butoni i emergjencës). Fike më parë ndalimin.' }, { status: 409 })
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: 'Mungon CRON_SECRET te Vercel.' }, { status: 500 })

  const startOfToday = new Date(); startOfToday.setUTCHours(0, 0, 0, 0)
  const pending = await prisma.trialParticipant.count({
    where: { status: 'active', OR: [{ lastDailyProcessedAt: null }, { lastDailyProcessedAt: { lt: startOfToday } }] },
  })
  if (pending === 0) return NextResponse.json({ ok: true, pending: 0, message: 'Të gjithë klientët aktivë janë përpunuar sot.' })

  await logAdminAction('agent_run_now', `${pending} klientë në pritje${settings.testMode ? ' (modalitet TEST)' : ''}`)
  after(async () => {
    try {
      await fetch(`${appUrl()}/api/cron/daily-leads`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` }, signal: AbortSignal.timeout(6000) })
    } catch { /* timeout = thirrja po punon */ }
  })
  return NextResponse.json({ ok: true, pending, message: `Agjenti filloi për ${pending} klientë. Ndiq progresin te "Ekzekutimet".` })
}
