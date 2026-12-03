import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { resolveCustomer } from '@/lib/customer-auth'
import { resolvePrice } from '@/lib/pricing'
import { priceForMonths, formatMoney } from '@/lib/invoice-calc'
import { createInvoice, renderDocuments, b64 } from '@/lib/invoices'
import { getBillingSettings, parseAllowedMonths, parseBankAccounts } from '@/lib/billing-settings'
import { getCardProvider } from '@/lib/providers'
import { sendBankTransferEmail } from '@/lib/resend'
import { localeOfParticipant, dict } from '@/lib/i18n'
import { delivered } from '@/lib/mailer'
import { notifyAdmin } from '@/lib/notify'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

const schema = z.object({
  months: z.coerce.number().int().min(1).max(60),
  promoCode: z.string().trim().max(40).optional().default(''),
  method: z.enum(['card', 'bank']),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'You must accept the service agreement.' }) }),
  billing: z.object({
    company: z.string().trim().max(160).optional().default(''),
    address: z.string().trim().min(5, 'Please enter your billing address.').max(300),
    country: z.string().trim().min(2, 'Please enter your country.').max(80),
    taxId: z.string().trim().max(60).optional().default(''),
  }),
})

// Fillon pagesën për periudhën e zgjedhur:
//   1) validon, llogarit çmimin (standard/promo/kod) x muaj
//   2) krijon FATURË me numër vijues + ruan pranimin e kontratës (koha + IP)
//   3) card -> ofruesi (POK) kthen faqen e pagesës;  bank -> email me udhëzime + FATURË + KONTRATË (PDF)
export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const rl = await checkRateLimit(`checkout:${ip}`, 20, 60 * 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'Too many attempts — try again later.' }, { status: 429 })

  const parsed = schema.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Please check the form.' }, { status: 400 })
  const d = parsed.data

  const who = await resolveCustomer()
  if (!who) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 })
  const participant = await prisma.trialParticipant.findUnique({ where: { participantId: who.participantId }, include: { serviceProfile: true } })
  if (!participant) return NextResponse.json({ error: 'Account not found.' }, { status: 404 })
  if (participant.participantType === 'student') return NextResponse.json({ error: 'Not applicable.' }, { status: 400 })

  const settings = await getBillingSettings()
  if (!parseAllowedMonths(settings.allowedMonths).includes(d.months)) {
    return NextResponse.json({ error: 'This period is not available.' }, { status: 400 })
  }
  const quote = await resolvePrice(d.promoCode)
  if (quote.codeError && d.promoCode) return NextResponse.json({ error: quote.codeError }, { status: 400 })
  const priceEur = priceForMonths(quote.priceEur, d.months)

  const provider = d.method === 'card' ? getCardProvider() : null
  if (d.method === 'card' && !provider) {
    return NextResponse.json({ error: 'Card payments are not available right now. Please choose bank transfer.' }, { status: 400 })
  }

  // Ruaj të dhënat e faturimit te klienti + anulo faturat e vjetra të papaguara (mbetet vetëm e fundit e hapur).
  await prisma.trialParticipant.update({
    where: { participantId: participant.participantId },
    data: { billingCompany: d.billing.company || null, billingAddress: d.billing.address, billingCountry: d.billing.country, billingTaxId: d.billing.taxId || null, signupPriceEur: priceEur, promoCode: quote.promoCode },
  })
  await prisma.invoice.updateMany({ where: { participantId: participant.participantId, status: 'issued' }, data: { status: 'void' } })

  const invoice = await createInvoice({
    participantId: participant.participantId, months: d.months, priceEur, promoCode: quote.promoCode, method: d.method,
    buyer: { name: participant.name, email: participant.email, company: d.billing.company, address: d.billing.address, taxId: d.billing.taxId, country: d.billing.country },
    termsAcceptedIp: ip,
  })

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''

  // ---------------- KARTË ----------------
  if (d.method === 'card' && provider) {
    try {
      const res = await provider.createCheckout({
        invoice: { id: invoice.id, number: invoice.number, grossCents: invoice.grossCents, currency: invoice.currency, months: invoice.months },
        buyerEmail: participant.email, buyerName: participant.name,
        successUrl: `${appUrl}/renew?paid=1`, cancelUrl: `${appUrl}/renew`,
        webhookUrl: `${appUrl}/api/webhooks/${provider.id}`,
      })
      await prisma.invoice.update({ where: { id: invoice.id }, data: { provider: provider.id, externalId: res.externalId } })
      return NextResponse.json({ ok: true, url: res.url, invoiceNumber: invoice.number, invoiceId: invoice.id })
    } catch (err: any) {
      await prisma.invoice.update({ where: { id: invoice.id }, data: { status: 'void' } })
      await notifyAdmin(participant.participantId, 'error', 'critical', `Card checkout failed for ${participant.email}: ${String(err?.message || err).slice(0, 200)}`)
      return NextResponse.json({ error: 'Could not start the card payment. Please try again or choose bank transfer.' }, { status: 502 })
    }
  }

  // ---------------- BANKË ----------------
  const banks = parseBankAccounts(settings.bankAccounts)
  const locale = localeOfParticipant(participant)
  const docs = await renderDocuments(invoice, locale)
  const mail = await sendBankTransferEmail({
    to: participant.email, name: participant.name, locale, invoiceNumber: invoice.number,
    amountText: formatMoney(invoice.grossCents, invoice.currency), dueDate: invoice.dueAt.toISOString().slice(0, 10),
    months: invoice.months, banks, supportEmail: settings.email,
    attachments: [
      { filename: `${dict(locale).pdf.fileInvoice}-${invoice.number}.pdf`, content: b64(docs.invoicePdf) },
      { filename: `${dict(locale).pdf.fileAgreement}-${invoice.number}.pdf`, content: b64(docs.contractPdf) },
    ],
  })
  const emailed = delivered(mail)
  await notifyAdmin(
    participant.participantId, 'payment', 'warning',
    `⏳ ${participant.name} (${participant.email}) pret të paguajë me bankë ${formatMoney(invoice.grossCents)} — faturë ${invoice.number}. Pasi ta shohësh pagesën: "Mark as paid".`
  )
  return NextResponse.json({
    ok: true, invoiceNumber: invoice.number, invoiceId: invoice.id, emailed,
    bank: { amountText: formatMoney(invoice.grossCents, invoice.currency), reference: invoice.number, dueDate: invoice.dueAt.toISOString().slice(0, 10), accounts: banks },
  })
}
