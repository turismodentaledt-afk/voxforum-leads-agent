import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAdminAction } from '@/lib/audit'

// Mbrohet nga middleware.ts (session cookie), njësoj si pjesa tjetër e
// /api/dashboard/*. Vendos VETËM flamurin `cancelRequested` — run-i vetë
// (daily-leads/route.ts, sponsor-engine.ts) e kontrollon këtë flamur te
// çdo "checkpoint" (para çdo participant/sponsor, industrie/query, dhe
// grupi kompanish) dhe ndalon vetë, gjë e vetmja mënyrë reale për të
// ndikuar një funksion serverless që tashmë është duke ekzekutuar —
// s'ka "kill" të jashtëm në Vercel për një invokim specifik funksioni.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const run = await prisma.agentRun.findUnique({ where: { id } })
  if (!run) {
    return NextResponse.json({ error: 'run not found' }, { status: 404 })
  }
  if (run.status !== 'RUNNING') {
    return NextResponse.json({ error: 'run is not RUNNING, nothing to cancel' }, { status: 400 })
  }

  const updated = await prisma.agentRun.update({
    where: { id },
    data: { cancelRequested: true },
  })

  await logAdminAction('run_cancel_requested', `runId=${id}`)

  return NextResponse.json({ ok: true, run: updated })
}
