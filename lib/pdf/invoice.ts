import { PdfWriter, MARGIN } from './writer'
import { formatMoney } from '../invoice-calc'
import { dict, fmt, monthsText } from '../i18n'
import type { Locale } from '../geo'
import type { BankAccount } from '../billing-settings'

export interface InvoicePdfData {
  number: string
  status: string // issued | paid | void
  method: string // card | bank | manual
  months: number
  currency: string
  grossCents: number
  netCents: number
  vatCents: number
  vatRate: number
  issuedAt: Date
  dueAt: Date
  paidAt: Date | null
  periodStart: Date | null
  periodEnd: Date | null
  buyerName: string
  buyerEmail: string
  buyerCompany: string | null
  buyerAddress: string | null
  buyerTaxId: string | null
  buyerCountry: string | null
}

export interface SellerData {
  companyName: string
  legalAddress: string
  taxId: string
  email: string
  phone: string
  website: string
  invoiceTitle: string
  invoiceNotes: string
  bankAccounts: BankAccount[]
}

const d = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : '-')

export async function renderInvoicePdf(inv: InvoicePdfData, seller: SellerData, serviceName: string, locale: Locale = 'en'): Promise<Uint8Array> {
  const T = dict(locale).pdf
  const paid = inv.status === 'paid'
  // Titulli i vendosur nga admini ka përparësi; nëse është ai default anglisht, përdoret përkthimi i gjuhës së klientit.
  const customTitle = seller.invoiceTitle && seller.invoiceTitle !== 'Proforma Invoice' && seller.invoiceTitle !== 'Invoice' ? seller.invoiceTitle : ''
  const title = paid ? T.receiptTitle : customTitle || T.proformaTitle
  const w = await PdfWriter.create(`${title} ${inv.number}`)
  const right = w.width - MARGIN

  // --- Titulli + meta ---
  w.y -= 8
  w.textAt(title, MARGIN, w.y - 16, { size: 20, bold: true })
  w.textAt(`${T.no} ${inv.number}`, right, w.y - 14, { size: 11, bold: true, alignRight: true })
  w.textAt(`${T.issued}: ${d(inv.issuedAt)}`, right, w.y - 29, { size: 9, alignRight: true, color: [0.4, 0.4, 0.4] })
  w.textAt(paid ? `${T.paid}: ${d(inv.paidAt)}` : `${T.due}: ${d(inv.dueAt)}`, right, w.y - 41, { size: 9, alignRight: true, color: paid ? [0.03, 0.46, 0.28] : [0.7, 0.28, 0.03], bold: true })
  w.y -= 58
  w.rule(4)

  // --- Shitësi / Blerësi ---
  const colX2 = MARGIN + w.contentWidth / 2 + 10
  const startY = w.y
  w.textAt(T.from, MARGIN, startY - 10, { size: 8, bold: true, color: [0.5, 0.5, 0.5] })
  w.textAt(T.billTo, colX2, startY - 10, { size: 8, bold: true, color: [0.5, 0.5, 0.5] })

  const sellerLines = [
    seller.companyName || dict(locale).contract.companyName, seller.legalAddress,
    seller.taxId ? `${T.taxId}: ${seller.taxId}` : '', seller.email, seller.phone, seller.website,
  ].filter(Boolean)
  const buyerLines = [
    inv.buyerCompany || inv.buyerName, inv.buyerCompany ? `${T.attn}: ${inv.buyerName}` : '', inv.buyerAddress || '',
    inv.buyerCountry || '', inv.buyerTaxId ? `${T.taxId}: ${inv.buyerTaxId}` : '', inv.buyerEmail,
  ].filter(Boolean)

  let ly = startY - 24, ry = startY - 24
  for (const [i, l] of sellerLines.entries()) {
    for (const wl of w.wrap(l, 10, w.contentWidth / 2 - 15, i === 0)) { w.textAt(wl, MARGIN, ly, { size: 10, bold: i === 0 }); ly -= 13 }
  }
  for (const [i, l] of buyerLines.entries()) {
    for (const wl of w.wrap(l, 10, w.contentWidth / 2 - 10, i === 0)) { w.textAt(wl, colX2, ry, { size: 10, bold: i === 0 }); ry -= 13 }
  }
  w.y = Math.min(ly, ry) - 10

  // --- Tabela ---
  w.rule(2)
  w.ensure(60)
  const cDesc = MARGIN, cNet = right - 190, cVat = right - 105, cGross = right
  w.textAt(T.description, cDesc, w.y - 12, { size: 9, bold: true, color: [0.4, 0.4, 0.4] })
  w.textAt(T.net, cNet, w.y - 12, { size: 9, bold: true, alignRight: true, color: [0.4, 0.4, 0.4] })
  w.textAt(T.vat, cVat, w.y - 12, { size: 9, bold: true, alignRight: true, color: [0.4, 0.4, 0.4] })
  w.textAt(T.total, cGross, w.y - 12, { size: 9, bold: true, alignRight: true, color: [0.4, 0.4, 0.4] })
  w.y -= 22
  w.rule(2)

  const periodTxt = monthsText(locale, inv.months)
  const period = inv.periodStart && inv.periodEnd
    ? fmt(T.servicePeriod, { from: d(inv.periodStart), to: d(inv.periodEnd) })
    : fmt(T.servicePeriodPending, { period: periodTxt })
  const desc = `${fmt(T.service, { brand: serviceName, period: periodTxt })}\n${period}`
  const descLines = w.wrap(desc, 10, cNet - 70 - cDesc)
  const rowTop = w.y
  descLines.forEach((l, i) => w.textAt(l, cDesc, rowTop - 14 - i * 13, { size: 10, bold: i === 0 }))
  w.textAt(formatMoney(inv.netCents, inv.currency), cNet, rowTop - 14, { size: 10, alignRight: true })
  w.textAt(inv.vatRate ? `${inv.vatRate}%` : '0%', cVat, rowTop - 14, { size: 10, alignRight: true })
  w.textAt(formatMoney(inv.grossCents, inv.currency), cGross, rowTop - 14, { size: 10, alignRight: true })
  w.y = rowTop - 14 - descLines.length * 13 - 4
  w.rule(4)

  // --- Totalet ---
  w.ensure(70)
  const tx = right
  const line = (label: string, value: string, bold = false, size = 10) => {
    w.y -= size + 6
    w.textAt(label, tx - 130, w.y, { size, bold, alignRight: true, color: [0.35, 0.35, 0.35] })
    w.textAt(value, tx, w.y, { size, bold, alignRight: true })
  }
  line(T.subtotal, formatMoney(inv.netCents, inv.currency))
  line(inv.vatRate ? fmt(T.vatRate, { rate: inv.vatRate }) : T.vatNA, formatMoney(inv.vatCents, inv.currency))
  line(paid ? T.totalPaid : T.totalDue, formatMoney(inv.grossCents, inv.currency), true, 12)
  w.y -= 14

  // --- Pagesa ---
  w.ensure(100)
  if (paid) {
    w.paragraph(fmt(inv.method === 'card' ? T.paidCard : inv.method === 'bank' ? T.paidBank : T.paidOther, { date: d(inv.paidAt) }), { size: 10, bold: true, color: [0.03, 0.46, 0.28], gap: 6 })
  } else if (inv.method === 'bank' && seller.bankAccounts.length) {
    w.paragraph(T.bankTitle, { size: 11, bold: true, gap: 2 })
    for (const a of seller.bankAccounts) {
      w.ensure(70)
      w.paragraph(
        `${a.bankName || ''}${a.accountHolder ? ` - ${a.accountHolder}` : ''}\n${T.iban}: ${a.iban}${a.swift ? `\n${T.swift}: ${a.swift}` : ''}\n${T.currency}: ${a.currency}`,
        { size: 10, gap: 6 }
      )
    }
    w.paragraph(`${T.reference}: ${inv.number}\n${T.amount}: ${formatMoney(inv.grossCents, inv.currency)}   |   ${T.dueDate}: ${d(inv.dueAt)}`, { size: 10, bold: true, gap: 6 })
    w.paragraph(T.startsAfter, { size: 9, color: [0.4, 0.4, 0.4], gap: 6 })
  }

  if (seller.invoiceNotes.trim()) {
    w.rule(4)
    w.paragraph(seller.invoiceNotes, { size: 9, color: [0.35, 0.35, 0.35] })
  }
  return w.bytes()
}
