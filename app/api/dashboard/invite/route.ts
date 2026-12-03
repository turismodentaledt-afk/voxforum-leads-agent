import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { signResetToken } from '@/lib/auth-token'
import { passwordFingerprint } from '@/lib/password'
import { sendPasswordResetEmail } from '@/lib/resend'
import { localeOfParticipant } from '@/lib/i18n'
import { logAdminAction } from '@/lib/audit'

// Admini i dërgon klientit (p.sh. nga VoxForum, pa fjalëkalim) linkun për të vendosur fjalëkalimin.
export async function POST(req: NextRequest) {
  const { participantId } = await req.json().catch(() => ({}))
  const p = participantId ? await prisma.trialParticipant.findUnique({ where: { participantId }, include: { serviceProfile: true } }) : null
  if (!p) return NextResponse.json({ error: 'participant not found' }, { status: 404 })
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  const token = await signResetToken(p.participantId, passwordFingerprint(p.passwordHash), 7 * 86400)
  const mail = await sendPasswordResetEmail({ to: p.email, name: p.name, locale: localeOfParticipant(p), url: `${appUrl}/reset-password?t=${encodeURIComponent(token)}`, invite: true })
  if (mail.status === 'failed' || mail.status === 'blocked') return NextResponse.json({ error: mail.reason || 'Email-i nuk u dërgua' }, { status: 502 })
  await logAdminAction('account_invite_sent', `${p.name} (${p.email})`)
  return NextResponse.json({ ok: true })
}
