import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import Groq from 'groq-sdk'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { sendOutreachEmail } from '@/lib/resend'
import { delivered } from '@/lib/mailer'
import { buildReplyToAddress } from '@/lib/reply-address'
import { verifyLeadToken } from '@/lib/auth-token'
import { buildOutreachCompliance } from '@/lib/outreach'
import { esc } from '@/lib/html'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// Version SPONSOR i /api/leads/agent-contact — logjikë identike, thjesht
// "dërguesi" këtu është sponsori (sponsor.companyName + sponsor.description),
// jo një participant individual. E njëjta kujdes ligjor/teknik vlen: kjo
// dërgon email drejt palës së tretë, VETËM me kërkesë eksplicite (këtu:
// klikim nga vetë sponsori te email-i i tij i leads-eve), respekton TEST mode.
export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const rl = await checkRateLimit(`sponsor-agent-contact:${ip}`, 10, 60 * 1000)
  if (!rl.allowed) {
    return NextResponse.json({ error: 'too many requests' }, { status: 429 })
  }

  const { token, contactPhone, senderDisplayName } = await req.json()
  const leadId = await verifyLeadToken(token)
  if (!leadId) {
    return NextResponse.json({ error: 'invalid or expired link' }, { status: 401 })
  }
  if (!contactPhone || !senderDisplayName) {
    return NextResponse.json({ error: 'phone number and name/company are required for the email signature' }, { status: 400 })
  }

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { sponsor: true },
  })
  if (!lead || !lead.contactEmail || !lead.sponsor) {
    return NextResponse.json({ error: 'lead or contact email not found' }, { status: 404 })
  }
  if (lead.agentContactRequested) {
    return NextResponse.json({ error: 'already contacted' }, { status: 409 })
  }

  const draft = await groq.chat.completions.create({
    model: 'openai/gpt-oss-120b',
    temperature: 0.4,
    messages: [
      {
        role: 'system',
        content: `Write a short, professional, non-pushy business introduction email in ENGLISH,
from the sender to the receiving company. Base it ONLY on the given service description — do not
invent facts. Keep it under 120 words. Do NOT include a sign-off/signature (e.g. "Best regards, ...")
— that will be appended separately.`,
      },
      {
        role: 'user',
        content: `Sender: ${senderDisplayName}\nSender's service: ${lead.sponsor.description}\nReceiving company: ${lead.companyName}`,
      },
    ],
  })

  const emailBodyRaw = draft.choices[0]?.message?.content || ''
  const compliance = await buildOutreachCompliance(lead.id, senderDisplayName)
  const emailBody = `${emailBodyRaw}\n\nBest regards,\n${senderDisplayName}\n${contactPhone}`
  const subject = `Introduction: ${senderDisplayName}`

  // Porta e email-eve: TEST -> email-i i testit, emergjencë -> bllokim, çregjistruar -> bllokim.
  const mail = await sendOutreachEmail({
    to: lead.contactEmail, replyTo: buildReplyToAddress(lead.id, lead.sponsor.contactEmail), subject,
    html: esc(emailBody).replace(/\n/g, '<br/>') + compliance.htmlFooter, text: emailBody + compliance.textFooter,
    headers: compliance.headers, leadId: lead.id,
  })
  if (mail.status === 'blocked') return NextResponse.json({ error: 'Email sending is not possible right now (paused or the company opted out).' }, { status: 403 })
  if (!delivered(mail)) return NextResponse.json({ error: 'email send failed' }, { status: 502 })

  await prisma.lead.update({
    where: { id: lead.id },
    data: {
      agentContactRequested: true, agentContactSentAt: new Date(), status: 'contacted',
      senderDisplayName, senderPhone: contactPhone,
    },
  })

  return NextResponse.json({ ok: true, testMode: mail.status === 'redirected' })
}
