import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyUnsubscribeToken } from '@/lib/auth-token'
import { suppressEmail } from '@/lib/suppression'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

// POST (jo GET): skanerët e email-it hapin linqet GET automatikisht dhe do e
// çregjistronin kë të pafajshëm. Faqja /unsubscribe e thërret këtë me klikim;
// klientët e email-it (Gmail "Unsubscribe") e thërrasin si one-click POST.
export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const rl = await checkRateLimit(`unsubscribe:${ip}`, 20, 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'too many requests' }, { status: 429 })

  const token = req.nextUrl.searchParams.get('t') || (await req.json().catch(() => ({})))?.token
  const leadId = await verifyUnsubscribeToken(token)
  if (!leadId) return NextResponse.json({ error: 'invalid link' }, { status: 400 })

  const lead = await prisma.lead.findUnique({ where: { id: leadId }, select: { contactEmail: true } })
  if (!lead?.contactEmail) return NextResponse.json({ ok: true }) // s'ka çfarë të bllokohet

  await suppressEmail(lead.contactEmail, 'unsubscribed')
  // Ndalo çdo follow-up të ardhshëm për këtë adresë.
  await prisma.lead.updateMany({
    where: { contactEmail: lead.contactEmail, followUpStoppedReason: null },
    data: { followUpStoppedReason: 'unsubscribed' },
  })
  return NextResponse.json({ ok: true })
}
