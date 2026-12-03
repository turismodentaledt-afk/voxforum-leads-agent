import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { presentRun } from '@/lib/runs-view'

export async function GET() {
  const runs = await prisma.agentRun.findMany({
    orderBy: { startedAt: 'desc' },
    take: 50,
    include: {
      sponsor: { select: { companyName: true } },
      participant: { select: { name: true } },
      searches: { orderBy: { createdAt: 'desc' } },
      leads: { select: { id: true, companyName: true, confidence: true, qualificationReason: true } },
    },
  })

  return NextResponse.json({ runs: runs.map(presentRun) })
}
