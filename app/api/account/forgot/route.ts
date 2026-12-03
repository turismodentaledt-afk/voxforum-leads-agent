import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { signResetToken } from '@/lib/auth-token'
import { passwordFingerprint } from '@/lib/password'
import { sendPasswordResetEmail } from '@/lib/resend'
import { localeOfParticipant } from '@/lib/i18n'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

// Gjithmonë përgjigje e njëjtë (s'zbulon nëse email-i ekziston). Max 3 kërkesa/orë për email, 10/orë për IP.
export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const { email: raw } = await req.json().catch(() => ({}))
  const email = String(raw || '').trim().toLowerCase()
  const generic = NextResponse.json({ ok: true })
  if (!email || email.length > 200 || !email.includes('@')) return generic

  const [a, b] = await Promise.all([
    checkRateLimit(`forgot-ip:${ip}`, 10, 60 * 60 * 1000),
    checkRateLimit(`forgot-em:${email}`, 3, 60 * 60 * 1000),
  ])
  if (!a.allowed || !b.allowed) return generic

  const account = await prisma.trialParticipant.findFirst({ where: { email }, orderBy: { createdAt: 'desc' }, include: { serviceProfile: true } })
  if (account) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
    const token = await signResetToken(account.participantId, passwordFingerprint(account.passwordHash))
    await sendPasswordResetEmail({ to: account.email, name: account.name, locale: localeOfParticipant(account), url: `${appUrl}/reset-password?t=${encodeURIComponent(token)}` })
  }
  return generic
}
