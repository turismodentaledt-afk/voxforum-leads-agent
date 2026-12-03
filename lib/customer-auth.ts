import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from './prisma'
import { verifyCustomerSession } from './auth-token'
import { passwordFingerprint } from './password'

export const CUSTOMER_COOKIE = 'customer_session'

export const customerCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 14, // 14 ditë
}

// Kush është klienti për këtë kërkesë? VETËM sesion i vlefshëm (login me email + fjalëkalim).
// Asnjë link nga email-i s'hap më të dhëna direkt — çdo buton "Hap dashboard-in" çon te faqja e hyrjes.
// Sesioni ndërpritet automatikisht kur ndryshon fjalëkalimi.
export async function resolveCustomer(): Promise<{ participantId: string } | null> {
  const jar = await cookies()
  const session = await verifyCustomerSession(jar.get(CUSTOMER_COOKIE)?.value)
  if (!session) return null
  const p = await prisma.trialParticipant.findUnique({
    where: { participantId: session.participantId }, select: { participantId: true, passwordHash: true },
  })
  if (!p || passwordFingerprint(p.passwordHash) !== session.fp) return null
  return { participantId: p.participantId }
}

// Për faqet: kërkon login; nëse s'ka, shkon te /login dhe pas hyrjes kthehet te "next".
export async function requireCustomer(next: string): Promise<{ participantId: string }> {
  const who = await resolveCustomer()
  if (!who) redirect(`/login?next=${encodeURIComponent(next)}`)
  return who
}

// Ruaj vetëm shtigje të brendshme si "next" (kundër open-redirect).
export function safeNext(next: string | null | undefined, fallback = '/my-leads'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback
  return next
}
