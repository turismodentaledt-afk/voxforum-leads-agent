import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword, passwordFingerprint } from '@/lib/password'
import { signCustomerSession } from '@/lib/auth-token'
import { CUSTOMER_COOKIE, customerCookieOptions, safeNext } from '@/lib/customer-auth'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

// Login klienti: email + fjalëkalim. Mesazh i njëjtë për "email s'ekziston" dhe "fjalëkalim i gabuar".
// Kufizim dyfish: sipas IP (30/15min) dhe sipas email-it (8/15min) — kundër brute-force dhe credential stuffing.
export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const body = await req.json().catch(() => ({}))
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')

  if (!email || !password || email.length > 200 || password.length > 200) {
    return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 })
  }
  const [rlIp, rlEmail] = await Promise.all([
    checkRateLimit(`clogin-ip:${ip}`, 30, 15 * 60 * 1000),
    checkRateLimit(`clogin-em:${email}`, 8, 15 * 60 * 1000),
  ])
  if (!rlIp.allowed || !rlEmail.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 })
  }

  const account = await prisma.trialParticipant.findFirst({
    where: { email, passwordHash: { not: null } },
    orderBy: { createdAt: 'desc' },
  })
  const ok = await verifyPassword(password, account?.passwordHash)
  if (!account || !ok) {
    return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 })
  }

  await prisma.trialParticipant.update({ where: { id: account.id }, data: { lastLoginAt: new Date() } })

  const res = NextResponse.json({ ok: true, redirect: safeNext(body.next) })
  res.cookies.set(CUSTOMER_COOKIE, await signCustomerSession(account.participantId, passwordFingerprint(account.passwordHash)), customerCookieOptions)
  return res
}
