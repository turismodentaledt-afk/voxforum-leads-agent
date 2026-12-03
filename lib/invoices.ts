import { prisma } from './prisma'
import { getBillingSettings, parseBankAccounts } from './billing-settings'
import { invoiceNumber, splitAmounts } from './invoice-calc'
import { renderInvoicePdf, type InvoicePdfData, type SellerData } from './pdf/invoice'
import { renderContractPdf } from './pdf/contract'
import { BRAND } from './brand'
import { localeForParticipantId } from './locale-db'
import type { Locale } from './geo'

export interface BuyerInfo {
  name: string
  email: string
  company?: string | null
  address?: string | null
  taxId?: string | null
  country?: string | null
}

// Krijon faturë me numër vijues. Rimerr në rast përplasjeje (@@unique year+seq) — dy porosi të njëkohshme
// nuk marrin kurrë të njëjtin numër.
export async function createInvoice(args: {
  participantId: string
  months: number
  priceEur: number
  promoCode: string | null
  method: 'card' | 'bank' | 'manual'
  buyer: BuyerInfo
  termsAcceptedIp: string | null
}) {
  const settings = await getBillingSettings()
  const amounts = splitAmounts(args.priceEur, settings.vatRate, settings.pricesIncludeVat)
  const now = new Date()
  const year = now.getUTCFullYear()

  for (let attempt = 0; attempt < 6; attempt++) {
    const last = await prisma.invoice.findFirst({ where: { year }, orderBy: { seq: 'desc' }, select: { seq: true } })
    const seq = (last?.seq ?? 0) + 1
    const number = invoiceNumber(settings.invoicePrefix, year, seq)
    try {
      return await prisma.invoice.create({
        data: {
          number, year, seq, participantId: args.participantId, status: 'issued', method: args.method,
          months: args.months, currency: 'EUR', ...amounts, vatRate: settings.vatRate,
          promoCode: args.promoCode, reference: number,
          buyerName: args.buyer.name, buyerEmail: args.buyer.email, buyerCompany: args.buyer.company || null,
          buyerAddress: args.buyer.address || null, buyerTaxId: args.buyer.taxId || null, buyerCountry: args.buyer.country || null,
          termsAcceptedAt: now, termsAcceptedIp: args.termsAcceptedIp,
          issuedAt: now, dueAt: new Date(now.getTime() + settings.dueDays * 86_400_000),
        },
      })
    } catch (e: any) {
      if (e?.code === 'P2002') continue // numri u mor nga një kërkesë paralele -> provo tjetrin
      throw e
    }
  }
  throw new Error('Could not allocate an invoice number')
}

export function toPdfData(inv: any): InvoicePdfData {
  return {
    number: inv.number, status: inv.status, method: inv.method, months: inv.months, currency: inv.currency,
    grossCents: inv.grossCents, netCents: inv.netCents, vatCents: inv.vatCents, vatRate: inv.vatRate,
    issuedAt: inv.issuedAt, dueAt: inv.dueAt, paidAt: inv.paidAt, periodStart: inv.periodStart, periodEnd: inv.periodEnd,
    buyerName: inv.buyerName, buyerEmail: inv.buyerEmail, buyerCompany: inv.buyerCompany, buyerAddress: inv.buyerAddress,
    buyerTaxId: inv.buyerTaxId, buyerCountry: inv.buyerCountry,
  }
}

// locale: gjuha e dokumenteve (default = gjuha e klientit të faturës).
export async function renderDocuments(inv: any, locale?: Locale): Promise<{ invoicePdf: Uint8Array; contractPdf: Uint8Array }> {
  const lang = locale ?? (await localeForParticipantId(inv.participantId))
  const s = await getBillingSettings()
  const seller: SellerData = {
    companyName: s.companyName, legalAddress: s.legalAddress, taxId: s.taxId, email: s.email, phone: s.phone, website: s.website,
    invoiceTitle: s.invoiceTitle, invoiceNotes: s.invoiceNotes, bankAccounts: parseBankAccounts(s.bankAccounts),
  }
  const data = toPdfData(inv)
  const [invoicePdf, contractPdf] = await Promise.all([
    renderInvoicePdf(data, seller, BRAND, lang),
    renderContractPdf(data, seller, {
      contractTemplate: s.contractTemplate, governingLaw: s.governingLaw, contractCity: s.contractCity,
      termsAcceptedAt: inv.termsAcceptedAt, termsAcceptedIp: inv.termsAcceptedIp,
    }, BRAND, lang),
  ])
  return { invoicePdf, contractPdf }
}

export function b64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64')
}
