import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { stripSecrets } from '@/lib/strip-secrets'

// KRITIKE (siguri e të dhënave): plani falas i Supabase s'ka ASNJË backup
// automatik. Ky endpoint eksporton çdo tabelë si JSON, e shkarkueshme me 1
// klik nga dashboard — rrjetë sigurie minimale derisa (nëse) të kalosh në
// planin Pro të Supabase (backup ditor automatik).
export async function GET() {
  const [participantsRaw, serviceProfiles, leads, feedback, subscriptions, sponsors, settings, notifications, auditLog, payments, pricing, promoCodes, suppressed] =
    await Promise.all([
      prisma.trialParticipant.findMany(),
      prisma.serviceProfile.findMany(),
      prisma.lead.findMany(),
      prisma.feedback.findMany(),
      prisma.subscription.findMany(),
      prisma.sponsorAccount.findMany(),
      prisma.agentSettings.findMany(),
      prisma.adminNotification.findMany(),
      prisma.adminActionLog.findMany(),
      prisma.payment.findMany(),
      prisma.pricingSettings.findMany(),
      prisma.promoCode.findMany(),
      prisma.suppressedEmail.findMany(),
    ])
  // Hash-et e fjalëkalimeve NUK eksportohen (pas restaurimit klientët përdorin "Forgot password").
  const participants = participantsRaw.map(stripSecrets)

  const backup = {
    exportedAt: new Date().toISOString(),
    participants,
    payments,
    pricing,
    promoCodes,
    suppressed,
    serviceProfiles,
    leads,
    feedback,
    subscriptions,
    sponsors,
    settings,
    notifications,
    auditLog,
  }

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="voxforum-agent-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  })
}
