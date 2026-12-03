import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyResetToken, signCustomerSession } from '@/lib/auth-token'
import { hashPassword, passwordFingerprint, validatePassword } from '@/lib/password'
import { CUSTOMER_COOKIE, customerCookieOptions } from '@/lib/customer-auth'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

// Vendos fjalëkalimin e ri me token reset (1 orë, njëpërdorimshëm: fp ndryshon pasi ruhet hash-i i ri).
export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(`reset-ip:${getClientIp(req)}`, 20, 60 * 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'Too many attempts.' }, { status: 429 })

  const { token, password } = await req.json().catch(() => ({}))
  const decoded = await verifyResetToken(token)
  if (!decoded) return NextResponse.json({ error: 'This link is invalid or has expired. Request a new one.' }, { status: 400 })

  const account = await prisma.trialParticipant.findUnique({ where: { participantId: decoded.participantId } })
  if (!account || passwordFingerprint(account.passwordHash) !== decoded.fp) {
    return NextResponse.json({ error: 'This link was already used or has expired. Request a new one.' }, { status: 400 })
  }
  const problem = validatePassword(String(password || ''), account.email)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })

  const hash = await hashPassword(String(password))
  // Njëjtat kredenciale për çdo regjistrim me këtë email (p.sh. VoxForum + direkt).
  await prisma.trialParticipant.updateMany({
    where: { email: account.email },
    data: { passwordHash: hash, emailVerifiedAt: account.emailVerifiedAt ?? new Date() }, // email-i u provua (mori linkun)
  })

  const res = NextResponse.json({ ok: true, redirect: '/my-leads' })
  res.cookies.set(CUSTOMER_COOKIE, await signCustomerSession(account.participantId, passwordFingerprint(hash)), customerCookieOptions)
  return res
}
