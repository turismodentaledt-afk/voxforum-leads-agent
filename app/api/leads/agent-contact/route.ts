import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import Groq from 'groq-sdk'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { buildReplyToAddress } from '@/lib/reply-address'
import { verifyLeadToken } from '@/lib/auth-token'
import { resolveCustomer } from '@/lib/customer-auth'
import { buildOutreachCompliance } from '@/lib/outreach'
import { sendOutreachEmail } from '@/lib/resend'
import { delivered } from '@/lib/mailer'
import { localeOfParticipant, dict, fmt } from '@/lib/i18n'
import { esc } from '@/lib/html'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// KËTU dërgohet email drejt një pale të tretë, prandaj:
//  (1) kërkon LOGIN dhe që lead-i të jetë i klientit të kyçur (jo vetëm një link);
//  (2) klienti SHEH dhe mund ta redaktojë tekstin para dërgimit (preview -> send);
//  (3) teksti, nënshkrimi dhe çregjistrimi janë në GJUHËN e vendit të kompanisë (= vendi i kërkimit të klientit);
//  (4) porta e email-eve zbaton TEST/LIVE, emergjencën dhe listën e çregjistrimeve.
export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const rl = await checkRateLimit(`agent-contact:${ip}`, 10, 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'Too many requests — try again in a minute.' }, { status: 429 })

  const who = await resolveCustomer()
  if (!who) return NextResponse.json({ error: 'Please log in to continue.' }, { status: 401 })

  const { token, action, contactPhone, senderDisplayName, body } = await req.json().catch(() => ({}))
  const leadId = await verifyLeadToken(token)
  if (!leadId) return NextResponse.json({ error: 'This link is invalid or has expired.' }, { status: 401 })
  if (action !== 'preview' && action !== 'send') return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  if (!contactPhone || !senderDisplayName) return NextResponse.json({ error: 'Your name and phone number are needed for the email signature.' }, { status: 400 })
  if (String(senderDisplayName).length > 120 || String(contactPhone).length > 40) return NextResponse.json({ error: 'Name or phone is too long.' }, { status: 400 })

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { participant: { include: { serviceProfile: true } } },
  })
  if (!lead || !lead.contactEmail || !lead.participant) return NextResponse.json({ error: 'Lead or contact email not found.' }, { status: 404 })
  if (lead.participantId !== who.participantId) return NextResponse.json({ error: 'This lead belongs to another account.' }, { status: 403 })
  if (lead.agentContactRequested) return NextResponse.json({ error: 'This company was already contacted.' }, { status: 409 })

  const locale = localeOfParticipant(lead.participant)
  const D = dict(locale)

  let draftBody: string
  if (action === 'preview' || !body) {
    const draft = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      temperature: 0.4,
      messages: [
        { role: 'system', content: fmt(D.ai.outreachSystem, { lang: D.langName }) },
        { role: 'user', content: `Sender: ${senderDisplayName}\nSender's service: ${lead.participant.serviceProfile?.serviceSummary}\nReceiving company: ${lead.companyName}\nWhy this company: ${lead.reasonMatched}` },
      ],
    })
    draftBody = (draft.choices[0]?.message?.content || '').trim()
    if (action === 'preview') return NextResponse.json({ ok: true, draft: draftBody })
  } else {
    draftBody = String(body).trim().slice(0, 1800)
    if (draftBody.length < 20) return NextResponse.json({ error: 'The message is too short.' }, { status: 400 })
  }

  const compliance = await buildOutreachCompliance(lead.id, senderDisplayName, locale)
  const emailBody = `${draftBody}\n\n${D.regards}\n${senderDisplayName}\n${contactPhone}`
  const mail = await sendOutreachEmail({
    to: lead.contactEmail, replyTo: buildReplyToAddress(lead.id, lead.participant.email),
    subject: fmt(D.outreach.subject, { sender: senderDisplayName }),
    html: esc(emailBody).replace(/\n/g, '<br/>') + compliance.htmlFooter,
    text: emailBody + compliance.textFooter, headers: compliance.headers, leadId: lead.id,
  })

  if (mail.status === 'blocked') {
    const msg = /Email-et janë të ndalura/.test(mail.reason || '')
      ? 'Email sending is temporarily paused. Please try again later.'
      : /çregjistrim|opted/i.test(mail.reason || '') ? 'This company asked not to be contacted.' : 'The email could not be sent right now.'
    return NextResponse.json({ error: msg }, { status: 403 })
  }
  if (!delivered(mail)) return NextResponse.json({ error: 'The email could not be sent. Please try again.' }, { status: 502 })

  await prisma.lead.update({
    where: { id: lead.id },
    data: { agentContactRequested: true, agentContactSentAt: new Date(), status: 'contacted', senderDisplayName, senderPhone: contactPhone },
  })
  return NextResponse.json({ ok: true, testMode: mail.status === 'redirected' })
}
