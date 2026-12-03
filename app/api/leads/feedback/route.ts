import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { notifyAdmin } from '@/lib/notify'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { recordIndustryFeedback } from '@/lib/learning-engine'
import { verifyLeadToken } from '@/lib/auth-token'

const VALID_OUTCOMES = ['relevant', 'not_relevant', 'converted', 'no_response']

// POST nga faqja /feedback (token i nënshkruar për atë lead).
export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const rl = await checkRateLimit(`feedback:${ip}`, 30, 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'too many requests' }, { status: 429 })

  const { token, outcome } = await req.json().catch(() => ({}))
  const leadId = await verifyLeadToken(token)
  if (!leadId) return NextResponse.json({ error: 'invalid or expired link' }, { status: 401 })
  if (!VALID_OUTCOMES.includes(outcome)) return NextResponse.json({ error: 'invalid outcome' }, { status: 400 })

  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead) return NextResponse.json({ error: 'lead not found' }, { status: 404 })

  await prisma.feedback.upsert({
    where: { leadId: lead.id },
    create: { leadId: lead.id, outcome },
    update: { outcome },
  })
  await prisma.lead.update({ where: { id: lead.id }, data: { status: outcome } })

  // MËSIMI — vetëm për participants biznes (shih shënimin origjinal te learning-engine).
  if (lead.sourceType === 'PARTICIPANT_TRANSCRIPT' && lead.participantId) {
    await recordIndustryFeedback(lead.participantId, lead.industryMatched, outcome)
  }
  if (outcome === 'converted' && lead.participantId) {
    await notifyAdmin(lead.participantId, 'converted', 'info', `${lead.website} u konvertua! 🎉`)
  }
  return NextResponse.json({ ok: true })
}
