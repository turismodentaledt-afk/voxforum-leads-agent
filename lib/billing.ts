import { prisma } from './prisma'
import { sendAccessActivatedEmail } from './resend'
import { notifyAdmin } from './notify'
import { logAdminAction } from './audit'
import { localeForParticipantId } from './locale-db'
import { dict } from './i18n'
import { addMonths } from './invoice-calc'
import { renderDocuments, b64 } from './invoices'

// ============================================================================
// AKTIVIZIM / RINOVIM I QASJES — thirret nga webhook-u i kartës (POK/mock) DHE nga "Mark as paid".
// Një vend i vetëm => sjellje e njëjtë:
//   • idempotent: i njëjti "reference" s'numërohet dy herë
//   • rinovimi para kohe SHTON periudhën mbi datën e mbarimit (s'humbet asnjë ditë)
//   • faturës i vendoset statusi "paid" + periudha; klienti merr email me faturën/kuponin + kontratën
// ============================================================================

const FOREVER_SENTINEL_MS = 800 * 86_400_000 // datat "2099" të sponsorëve = pa afat

export async function activateAccess(args: {
  participantId: string
  amountEur: number
  provider: 'pok' | 'mock' | 'manual'
  reference: string
  months?: number
  invoiceId?: string | null
  promoCode?: string | null
}): Promise<{ ok: boolean; alreadyProcessed?: boolean; periodEnd?: Date; renewal?: boolean }> {
  const already = await prisma.payment.findUnique({ where: { reference: args.reference } })
  if (already) return { ok: true, alreadyProcessed: true, periodEnd: already.periodEnd }

  const participant = await prisma.trialParticipant.findUnique({ where: { participantId: args.participantId } })
  if (!participant) return { ok: false }

  const now = new Date()
  const months = args.months && args.months > 0 ? Math.round(args.months) : 12
  const currentEnd = participant.trialEndsAt
  const hasFutureAccess =
    participant.status === 'active' &&
    currentEnd.getTime() > now.getTime() &&
    currentEnd.getTime() - now.getTime() < FOREVER_SENTINEL_MS
  const start = hasFutureAccess ? currentEnd : now
  const end = addMonths(start, months)
  const renewal = (await prisma.payment.count({ where: { participantId: args.participantId } })) > 0

  await prisma.$transaction([
    prisma.payment.create({
      data: {
        participantId: args.participantId, amountEur: args.amountEur, provider: args.provider, reference: args.reference,
        promoCode: args.promoCode || null, months, invoiceId: args.invoiceId || null, periodStart: start, periodEnd: end,
      },
    }),
    prisma.trialParticipant.update({
      where: { participantId: args.participantId },
      data: { status: 'active', trialEndsAt: end, signupPriceEur: args.amountEur },
    }),
    prisma.subscription.upsert({
      where: { participantId: args.participantId },
      create: { participantId: args.participantId, plan: 'prepaid', status: 'active' },
      update: { plan: 'prepaid', status: 'active' },
    }),
    ...(args.invoiceId
      ? [prisma.invoice.update({ where: { id: args.invoiceId }, data: { status: 'paid', paidAt: now, periodStart: start, periodEnd: end } })]
      : []),
    ...(args.promoCode ? [prisma.promoCode.updateMany({ where: { code: args.promoCode }, data: { uses: { increment: 1 } } })] : []),
  ])

  await logAdminAction(
    renewal ? 'access_renewed' : 'access_activated',
    `${participant.name} (${participant.email}) — €${args.amountEur} / ${months}m via ${args.provider}, qasje deri ${end.toISOString().slice(0, 10)}`
  )
  await notifyAdmin(
    args.participantId, 'payment', 'info',
    `💰 ${participant.name} ${renewal ? 'rinovoi' : 'u aktivizua'} — €${args.amountEur} (${months} muaj, ${args.provider}).`
  )

  // Email-i i aktivizimit (kupon + kontratë PDF në gjuhën e klientit). Porta e email-eve zbaton emergjencën; dështimi s'e prish aktivizimin.
  try {
    const locale = await localeForParticipantId(args.participantId)
    let attachments: { filename: string; content: string }[] = []
    if (args.invoiceId) {
      const inv = await prisma.invoice.findUnique({ where: { id: args.invoiceId } })
      if (inv) {
        const docs = await renderDocuments(inv, locale)
        const T = dict(locale).pdf
        attachments = [
          { filename: `${T.fileReceipt}-${inv.number}.pdf`, content: b64(docs.invoicePdf) },
          { filename: `${T.fileAgreement}-${inv.number}.pdf`, content: b64(docs.contractPdf) },
        ]
      }
    }
    await sendAccessActivatedEmail({ to: participant.email, name: participant.name, locale, periodEnd: end, amountEur: args.amountEur, renewal, attachments })
  } catch (err: any) {
    await notifyAdmin(args.participantId, 'error', 'warning', `Aktivizimi u krye, por email-i i konfirmimit nuk u dërgua: ${String(err?.message || err).slice(0, 160)}`).catch(() => null)
  }
  return { ok: true, periodEnd: end, renewal }
}

// Pagesë e konfirmuar për një faturë (nga webhook-u ose nga admini). Kontrollon shumën kur ofruesi e jep.
export async function completeInvoicePayment(args: {
  invoiceId?: string
  invoiceNumber?: string
  provider: 'pok' | 'mock' | 'manual'
  externalId: string
  paidCents?: number
}): Promise<{ ok: boolean; reason?: string }> {
  const inv = args.invoiceId
    ? await prisma.invoice.findUnique({ where: { id: args.invoiceId } })
    : args.invoiceNumber
      ? await prisma.invoice.findUnique({ where: { number: args.invoiceNumber } })
      : null
  if (!inv) return { ok: false, reason: 'invoice not found' }
  if (inv.status === 'paid') return { ok: true }
  if (inv.status === 'void') return { ok: false, reason: 'invoice is void' }

  if (args.paidCents != null && args.paidCents < inv.grossCents) {
    await notifyAdmin(
      inv.participantId, 'payment', 'critical',
      `⚠️ Shumë e pamjaftueshme për faturën ${inv.number}: paguar ${(args.paidCents / 100).toFixed(2)}, pritej ${(inv.grossCents / 100).toFixed(2)}. NUK u aktivizua.`
    )
    return { ok: false, reason: 'amount mismatch' }
  }

  const res = await activateAccess({
    participantId: inv.participantId,
    amountEur: Math.round(inv.grossCents / 100),
    provider: args.provider,
    reference: `${args.provider}:${args.externalId}`,
    months: inv.months,
    invoiceId: inv.id,
    promoCode: inv.promoCode,
  })
  return { ok: res.ok }
}
