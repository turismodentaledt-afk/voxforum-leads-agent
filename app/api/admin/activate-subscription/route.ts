import { NextRequest, NextResponse } from 'next/server'
import { isValidAdminSecret } from '@/lib/auth-token'
import { prisma } from '@/lib/prisma'

// Thirret nga butoni "Aktivizo Abonimin" te dashboard, VETËM pasi admini ka
// konfirmuar pagesën jashtë sistemit (transfertë, PayPal, etj.) — s'ka
// integrim pagese automatike ende, me qëllim (siç u vendos).
export async function POST(req: NextRequest) {
  const adminSecret = req.headers.get('x-admin-secret')
  if (!isValidAdminSecret(adminSecret)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { participantId } = await req.json()
  if (!participantId) {
    return NextResponse.json({ error: 'missing participantId' }, { status: 400 })
  }

  const nextRenewal = new Date()
  nextRenewal.setDate(nextRenewal.getDate() + 30) // rinovim mujor manual

  await prisma.trialParticipant.update({
    where: { participantId },
    data: { status: 'active', trialEndsAt: nextRenewal },
  })

  await prisma.subscription.upsert({
    where: { participantId },
    create: { participantId, plan: 'monthly_90', status: 'active', monthlyPriceEur: 90 },
    update: { plan: 'monthly_90', status: 'active', monthlyPriceEur: 90 },
  })

  return NextResponse.json({ ok: true, nextRenewal })
}
