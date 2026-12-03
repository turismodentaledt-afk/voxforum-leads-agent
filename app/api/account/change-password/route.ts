import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveCustomer, CUSTOMER_COOKIE, customerCookieOptions } from '@/lib/customer-auth'
import { hashPassword, verifyPassword, validatePassword, passwordFingerprint } from '@/lib/password'
import { signCustomerSession } from '@/lib/auth-token'
import { checkRateLimit } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  const who = await resolveCustomer()
  if (!who) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 })

  const rl = await checkRateLimit(`chpw:${who.participantId}`, 8, 15 * 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 })

  const { currentPassword, newPassword } = await req.json().catch(() => ({}))
  const account = await prisma.trialParticipant.findUnique({ where: { participantId: who.participantId } })
  if (!account || !(await verifyPassword(String(currentPassword || ''), account.passwordHash))) {
    return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 })
  }
  const problem = validatePassword(String(newPassword || ''), account.email)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })

  const hash = await hashPassword(String(newPassword))
  await prisma.trialParticipant.updateMany({ where: { email: account.email }, data: { passwordHash: hash } })

  // Sesionet e tjera skadojnë (fp ndryshoi); ky sesion rinovohet.
  const res = NextResponse.json({ ok: true })
  res.cookies.set(CUSTOMER_COOKIE, await signCustomerSession(account.participantId, passwordFingerprint(hash)), customerCookieOptions)
  return res
}
