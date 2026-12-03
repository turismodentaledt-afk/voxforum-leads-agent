import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { prisma } from '@/lib/prisma'
import { classifyReply } from '@/lib/reply-classifier'
import { forwardReplyEmail } from '@/lib/resend'
import { logEmail } from '@/lib/email-log'
import { localeForParticipantId } from '@/lib/locale-db'
import { suppressEmail } from '@/lib/suppression'

const resend = new Resend(process.env.RESEND_API_KEY)

// WEBHOOK PËR PËRGJIGJE HYRËSE (Resend inbound). Rrjedha:
//  1. Email-i që dërgon agjenti ka replyTo = lead-{leadId}@{domain inbound}.
//  2. Verifikojmë nënshkrimin e webhook-ut.
//  3. Nxjerrim leadId nga adresa "to", marrim përmbajtjen e plotë.
//  4. Klasifikojmë (positive/neutral/negative) — 1 thirrje Groq, e rrallë.
//  5. Ruajmë te Lead + PËRCJELLIM përgjigjen e plotë te marrësi i vërtetë
//     (participant/sponsor), të etiketuar. ASGJË s'fshihet.
export async function POST(req: NextRequest) {
  const rawBody = await req.text()

  let event: any
  try {
    event = resend.webhooks.verify({
      payload: rawBody,
      headers: {
        id: req.headers.get('svix-id') || '',
        timestamp: req.headers.get('svix-timestamp') || '',
        signature: req.headers.get('svix-signature') || '',
      },
      webhookSecret: process.env.RESEND_WEBHOOK_SECRET || '',
    })
  } catch {
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 })
  }

  if (event.type !== 'email.received') {
    return NextResponse.json({ ok: true, ignored: event.type })
  }

  // Skano TË GJITHA fushat e mundshme të marrësit (to/received_for/cc/bcc) —
  // nëse dikush e vendos adresën tonë në CC/BCC, ose Resend e raporton te
  // received_for, prapë e gjejmë leadId-n.
  const candidateAddresses: string[] = [
    ...(event.data?.to || []), ...(event.data?.received_for || []),
    ...(event.data?.cc || []), ...(event.data?.bcc || []),
  ]
  let leadId: string | null = null
  for (const addr of candidateAddresses) {
    const match = String(addr).match(/lead-([a-zA-Z0-9-]+)@/)
    if (match) { leadId = match[1]; break }
  }
  if (!leadId) return NextResponse.json({ ok: true, ignored: 'no lead id in recipient address' })

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { participant: true, sponsor: true },
  })
  if (!lead) return NextResponse.json({ ok: true, ignored: 'lead not found' })

  const realRecipient = lead.participant?.email || lead.sponsor?.contactEmail
  if (!realRecipient) return NextResponse.json({ ok: true, ignored: 'no real recipient for this lead' })

  let replyText = ''
  try {
    const { data: fullEmail } = await resend.emails.receiving.get(event.data.email_id)
    replyText = (fullEmail as any)?.text || (fullEmail as any)?.html?.replace(/<[^>]+>/g, ' ') || ''
  } catch {
    replyText = `(Could not load full reply content. Subject: ${event.data?.subject || 'n/a'})`
  }

  const classification = await classifyReply(replyText)

  await prisma.lead.update({
    where: { id: lead.id },
    data: {
      replyReceivedAt: new Date(),
      replyClassification: classification,
      replyPreview: replyText.slice(0, 280),
    },
  })

  // Përgjigje negative -> kjo adresë s'kontaktohet më nga askush, dhe ndalon follow-up.
  if (classification === 'negative' && lead.contactEmail) {
    await suppressEmail(lead.contactEmail, 'negative_reply').catch(() => null)
    await prisma.lead.update({ where: { id: lead.id }, data: { followUpStoppedReason: 'replied' } })
  }

  // Përcjellja kalon nga porta e email-eve: në TEST shkon te email-i i testit (jo te klienti i vërtetë), me emergjencë bllokohet
  // (përgjigja mbetet e ruajtur te lead: klasifikimi + parapamja, dhe shfaqet te dashboard).
  const locale = lead.participant ? await localeForParticipantId(lead.participant.participantId) : 'en'
  const mail = await forwardReplyEmail({
    to: realRecipient, locale, originalSender: event.data?.from || 'unknown sender', companyName: lead.companyName,
    classification, originalSubject: event.data?.subject || '(no subject)', replyBodyText: replyText,
  })
  if (mail.status === 'failed') return NextResponse.json({ error: 'forward failed' }, { status: 502 })

  return NextResponse.json({ ok: true, classification })
}
