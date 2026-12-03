import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { signSessionToken, safeEqual } from '@/lib/auth-token'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)

  // Mbrojtje bruto-force: max 5 përpjekje/15 min për IP.
  const rl = await checkRateLimit(`login:${ip}`, 5, 15 * 60 * 1000)
  if (!rl.allowed) {
    return NextResponse.redirect(new URL('/admin/login?error=ratelimit', req.url), 303)
  }

  const formData = await req.formData()
  const password = String(formData.get('password') || '')
  const expected = process.env.DASHBOARD_PASSWORD || ''

  if (!expected || !safeEqual(password, expected)) {
    return NextResponse.redirect(new URL('/admin/login?error=1', req.url), 303)
  }

  const res = NextResponse.redirect(new URL('/dashboard', req.url), 303)
  res.cookies.set('dashboard_session', await signSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  return res
}
