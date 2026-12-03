import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveCustomer } from '@/lib/customer-auth'

// Thirret nga /my-leads kur studenti klikon "I found what I was looking
// for" ose "Stop — don't send me more". Që të dyja NDALOJNË kërkimin (njësoj
// teknikisht — dallimi është vetëm arsyeja e ruajtur, për statistika), dhe
// që të dyja kthejnë linkun e kontributit VULLNETAR (jo pagesë e detyrueshme
// — shih shënimin te CONTRIBUTION_URL më poshtë).
export async function POST(req: NextRequest) {
  const { reason } = await req.json().catch(() => ({}))
  const participantId = (await resolveCustomer())?.participantId
  if (!participantId) {
    return NextResponse.json({ error: 'invalid or expired link' }, { status: 401 })
  }
  if (reason !== 'found_it' && reason !== 'manual_stop') {
    return NextResponse.json({ error: 'invalid params' }, { status: 400 })
  }

  const participant = await prisma.trialParticipant.findUnique({ where: { participantId } })
  if (!participant) {
    return NextResponse.json({ error: 'participant not found' }, { status: 404 })
  }
  if (participant.participantType !== 'student') {
    return NextResponse.json({ error: 'not applicable — this participant is not in student mode' }, { status: 400 })
  }

  await prisma.trialParticipant.update({
    where: { participantId },
    data: { jobSearchStoppedAt: new Date(), jobSearchStopReason: reason },
  })

  // KUJDES: kjo është vetëm një placeholder env-variable — Voxforum duhet
  // të vendosë KËTU linkun e vet real të kontributit (PayPal.me, Stripe
  // Payment Link, Buy Me a Coffee, etj). Pa e vendosur këtë variabël te
  // Vercel, fallback-u tregon vetëm një mesazh "së shpejti", jo link fals.
  const contributionUrl = process.env.CONTRIBUTION_URL || null

  return NextResponse.json({ ok: true, contributionUrl })
}
