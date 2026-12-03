import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveCustomer } from '@/lib/customer-auth'
import { signVerifyToken } from '@/lib/auth-token'
import { sendVerifyEmailEmail } from '@/lib/resend'
import { localeOfParticipant } from '@/lib/i18n'
import { checkRateLimit } from '@/lib/rate-limit'

export async function POST() {
  const who = await resolveCustomer()
  if (!who) return NextResponse.json({ error: 'Please log in.' }, { status: 401 })
  const rl = await checkRateLimit(`verify-resend:${who.participantId}`, 3, 60 * 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'Please wait before requesting another email.' }, { status: 429 })

  const p = await prisma.trialParticipant.findUnique({ where: { participantId: who.participantId }, include: { serviceProfile: true } })
  if (!p || p.emailVerifiedAt) return NextResponse.json({ ok: true })
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  await sendVerifyEmailEmail({ to: p.email, name: p.name, locale: localeOfParticipant(p), url: `${appUrl}/verify-email?t=${encodeURIComponent(await signVerifyToken(p.participantId, p.email))}` })
  return NextResponse.json({ ok: true })
}
