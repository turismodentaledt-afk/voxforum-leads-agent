import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAgentSettings } from '@/lib/agent-settings'
import { logAdminAction } from '@/lib/audit'

const LABELS: Record<string, string> = {
  stopAllAgents: 'Ndalo të gjithë agjentët',
  stopAllSearch: 'Ndalo kërkimin',
  stopAllEmails: 'Ndalo email-et',
}

// Mbrohet nga middleware (sesioni i adminit). Backend-i i respekton këta flamuj para çdo veprimi (cron-et, motorët, porta e email-eve).
export async function POST(req: NextRequest) {
  const { field, value } = await req.json().catch(() => ({}))
  if (!(field in LABELS) || typeof value !== 'boolean') {
    return NextResponse.json({ error: 'Butoni i emergjencës nuk njihet.' }, { status: 400 })
  }
  await getAgentSettings() // siguron që rreshti ekziston me default-et e sigurta (TEST mode i ndezur) para ndryshimit
  const settings = await prisma.agentSettings.update({ where: { id: 'singleton' }, data: { [field]: value } })
  await logAdminAction('emergency_control', `${LABELS[field]}: ${value ? 'NDEZUR' : 'FIKUR'}`)
  return NextResponse.json({ ok: true, settings })
}
