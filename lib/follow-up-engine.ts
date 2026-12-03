import { prisma } from './prisma'
import Groq from 'groq-sdk'
import { sendFollowUpEmail } from './resend'
import { buildReplyToAddress } from './reply-address'
import { isSuppressed } from './suppression'
import { buildOutreachCompliance } from './outreach'
import { canRunAgents, canSendEmails } from './agent-settings'
import { dict, fmt, localeOfParticipant } from './i18n'
import { delivered } from './mailer'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// Sa ditë pas email-it fillestar dërgohet follow-up-i. 5 ditë ~ 1 javë pune
// — mjaftueshëm kohë për përgjigje normale, jo aq shpejt sa të duket
// bezdisëse.
const FOLLOW_UP_AFTER_DAYS = 5
// MAKSIMUMI 1 follow-up gjithsej — "profesional, jo bezdisës" siç u kërkua
// eksplicit. Pas kësaj, sistemi ndalon vetë, pavarësisht a ka pasur
// përgjigje apo jo (s'kemi gjurmim përgjigjesh reale — shih shënimin te
// agent-contact/route.ts).
const MAX_FOLLOW_UPS = 1

// FOLLOW-UP ENGINE — VETËM për participants biznes/freelancer (kurrë
// student, ata s'kanë "kontaktoje ti" fare — lead-et e tyre s'kanë
// contactEmail, e pamundur strukturalisht të arrijnë këtu). Thirret 1 herë
// në ditë nga vetë cron-i i daily-leads (jo cron i veçantë — Vercel Hobby
// lejon max 2 cron jobs, dhe kjo është pjesë e natyrshme e po atij cikli
// ditor, jo diçka që ka nevojë kohë të vetën).
export async function sendLeadFollowUps(settings: any) {
  if (!canRunAgents(settings) || !canSendEmails(settings)) return { sent: 0, skipped: 'emergency stop active' }

  const cutoff = new Date(Date.now() - FOLLOW_UP_AFTER_DAYS * 24 * 60 * 60 * 1000)

  const candidates = await prisma.lead.findMany({
    where: {
      agentContactRequested: true,
      agentContactSentAt: { lte: cutoff },
      followUpCount: { lt: MAX_FOLLOW_UPS },
      followUpStoppedReason: null,
      contactEmail: { not: null },
      // PARTICIPANT_TRANSCRIPT (biznes/freelancer) + SPONSOR_DAILY. KURRË
      // STUDENT_JOB_SEARCH — s'ka kuptim follow-up për postime pune.
      sourceType: { in: ['PARTICIPANT_TRANSCRIPT', 'SPONSOR_DAILY'] },
    },
    include: { participant: true, sponsor: true, feedback: true },
  })

  let sent = 0

  for (const lead of candidates) {
    // Feedback lidhet vetëm me leads participant-i (studentë/biznes) —
    // sponsorët s'kanë ende mekanizëm feedback-u, kalojmë pa e kontrolluar
    // për ta te rasti sponsor.
    if (lead.sourceType === 'PARTICIPANT_TRANSCRIPT' && lead.feedback) {
      await prisma.lead.update({
        where: { id: lead.id },
        data: { followUpStoppedReason: 'feedback_given' },
      })
      continue
    }

    // Përcakton "dërguesin real" (kujt i përgjigjet email-i) sipas burimit:
    // participant individual, ose sponsor (kompani).
    const replyToEmail = lead.sourceType === 'SPONSOR_DAILY' ? lead.sponsor?.contactEmail : lead.participant?.email

    if (lead.sourceType === 'PARTICIPANT_TRANSCRIPT') {
      if (!lead.participant || lead.participant.participantType === 'student') continue
    } else if (lead.sourceType === 'SPONSOR_DAILY') {
      if (!lead.sponsor) continue
    }
    if (!replyToEmail || !lead.senderDisplayName || !lead.senderPhone || !lead.contactEmail) continue

    // Çregjistruar / përgjigje negative / tashmë ka përgjigjur -> asnjë follow-up.
    if (await isSuppressed(lead.contactEmail) || lead.replyReceivedAt) {
      await prisma.lead.update({
        where: { id: lead.id },
        data: { followUpStoppedReason: lead.replyReceivedAt ? 'replied' : 'unsubscribed' },
      })
      continue
    }

    try {
      // Gjuha = gjuha e vendit të kërkimit të klientit (kompania marrëse është aty); sponsorët: anglisht.
      const locale = lead.sourceType === 'PARTICIPANT_TRANSCRIPT'
        ? localeOfParticipant(await prisma.trialParticipant.findUnique({ where: { participantId: lead.participantId! }, include: { serviceProfile: true } }))
        : 'en'
      const D = dict(locale)

      const draft = await groq.chat.completions.create({
        model: 'openai/gpt-oss-120b',
        temperature: 0.4,
        messages: [
          { role: 'system', content: fmt(D.ai.followUpSystem, { lang: D.langName }) },
          { role: 'user', content: `Sender: ${lead.senderDisplayName}\nReceiving company: ${lead.companyName}\nOriginal context: introduction about ${lead.reasonMatched}` },
        ],
      })

      const bodyRaw = (draft.choices[0]?.message?.content || '').trim()
      if (bodyRaw.length < 15) throw new Error('empty follow-up draft')
      const compliance = await buildOutreachCompliance(lead.id, lead.senderDisplayName, locale)
      const emailBody = `${bodyRaw}\n\n${D.regards}\n${lead.senderDisplayName}\n${lead.senderPhone}${compliance.textFooter}`
      const subject = `Re: ${fmt(D.outreach.subject, { sender: lead.senderDisplayName })}`

      // Porta e email-eve: TEST -> email-i i testit; emergjencë -> bllokim; lista e çregjistrimeve -> bllokim.
      const mail = await sendFollowUpEmail(lead.contactEmail, buildReplyToAddress(lead.id, replyToEmail), subject, emailBody, compliance.headers, lead.id)
      if (!delivered(mail)) continue // s'u dërgua (bllokim/dështim): s'e numërojmë, provohet sërish më vonë

      await prisma.lead.update({
        where: { id: lead.id },
        data: { followUpCount: { increment: 1 }, followUpStoppedReason: 'max_reached' },
      })
      sent++
    } catch {
      /* provohet sërish në ekzekutimin e radhës */
    }
  }

  return { sent, candidates: candidates.length }
}
