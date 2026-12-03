import { PdfWriter, MARGIN } from './writer'
import { formatMoney } from '../invoice-calc'
import { dict, monthsText } from '../i18n'
import type { Locale } from '../geo'
import type { InvoicePdfData, SellerData } from './invoice'

// Shablloni standard jetoni te lib/i18n/{en,sq,de,it}.ts (contract.template) — sipas gjuhës së klientit.
// Admini mund ta zëvendësojë te dashboard (Billing settings -> Contract template); atëherë përdoret ai tekst për të gjithë.
// Placeholder-at: {{SELLER_NAME}} {{SELLER_ADDRESS}} {{SELLER_TAXID}} {{BUYER_NAME}} {{BUYER_ADDRESS}} {{BUYER_TAXID}}
// {{SERVICE}} {{MONTHS}} {{PRICE}} {{INVOICE_NUMBER}} {{DATE}} {{CITY}} {{LAW}}. "## " = titull; rresht bosh = paragraf i ri.
export const DEFAULT_CONTRACT_TEMPLATE = dict('en').contract.template

function fill(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{\{([A-Z_]+)\}\}/g, (_, k) => (k in vars ? vars[k] : `{{${k}}}`))
}

export interface ContractExtras {
  contractTemplate: string
  governingLaw: string
  contractCity: string
  termsAcceptedAt: Date | null
  termsAcceptedIp: string | null
}

export async function renderContractPdf(
  inv: InvoicePdfData, seller: SellerData, extras: ContractExtras, serviceName: string, locale: Locale = 'en'
): Promise<Uint8Array> {
  const C = dict(locale).contract
  const buyerName = inv.buyerCompany ? `${inv.buyerCompany} (${C.represented.replace('{name}', inv.buyerName)})` : inv.buyerName
  const vars: Record<string, string> = {
    SELLER_NAME: seller.companyName || C.companyName, SELLER_ADDRESS: seller.legalAddress || C.address,
    SELLER_TAXID: seller.taxId || '-', BUYER_NAME: buyerName,
    BUYER_ADDRESS: [inv.buyerAddress, inv.buyerCountry].filter(Boolean).join(', ') || '-',
    BUYER_TAXID: inv.buyerTaxId || '-', SERVICE: serviceName, MONTHS: monthsText(locale, inv.months),
    PRICE: formatMoney(inv.grossCents, inv.currency), INVOICE_NUMBER: inv.number,
    DATE: inv.issuedAt.toISOString().slice(0, 10), CITY: extras.contractCity || '-',
    LAW: !extras.governingLaw || extras.governingLaw === 'the laws of the Republic of Albania' ? C.defaultLaw : extras.governingLaw,
  }
  const body = fill(extras.contractTemplate.trim() || C.template, vars)

  const w = await PdfWriter.create(`${C.title} ${inv.number}`)
  w.y -= 6
  w.paragraph(C.title, { size: 18, bold: true })
  w.paragraph(`${C.ref} ${inv.number}  |  ${monthsText(locale, inv.months)}  |  ${vars.DATE}`, { size: 9, color: [0.4, 0.4, 0.4], gap: 4 })
  w.rule(4)

  for (const block of body.split(/\n{2,}/)) {
    for (const rawLine of block.split('\n')) {
      const line = rawLine.trimEnd()
      if (line.startsWith('## ')) { w.space(6); w.paragraph(line.slice(3), { size: 11, bold: true, gap: 1 }) }
      else if (line) w.paragraph(line, { size: 10, gap: 1 })
    }
    w.space(5)
  }

  // Nënshkrimet
  w.ensure(120)
  w.rule(6)
  const mid = MARGIN + w.contentWidth / 2 + 10
  const top = w.y
  w.textAt(C.provider, MARGIN, top - 12, { size: 8, bold: true, color: [0.5, 0.5, 0.5] })
  w.textAt(C.client, mid, top - 12, { size: 8, bold: true, color: [0.5, 0.5, 0.5] })
  w.textAt(seller.companyName || C.companyName, MARGIN, top - 30, { size: 10, bold: true })
  const clientLines = w.wrap(inv.buyerCompany || inv.buyerName, 10, w.contentWidth / 2 - 10, true)
  clientLines.forEach((l, i) => w.textAt(l, mid, top - 30 - i * 12, { size: 10, bold: true }))
  const repY = top - 30 - clientLines.length * 12
  if (inv.buyerCompany) w.textAt(C.represented.replace('{name}', inv.buyerName), mid, repY, { size: 9, color: [0.4, 0.4, 0.4] })
  w.textAt(C.issuedElectronically, MARGIN, top - 44, { size: 9, color: [0.4, 0.4, 0.4] })
  const acc = extras.termsAcceptedAt
    ? `${C.accepted.replace('{when}', extras.termsAcceptedAt.toISOString().replace('T', ' ').slice(0, 16))}${extras.termsAcceptedIp ? C.acceptedIp.replace('{ip}', extras.termsAcceptedIp) : ''}`
    : C.pending
  const accLines = w.wrap(acc, 9, w.contentWidth / 2 - 10)
  const accTop = repY - (inv.buyerCompany ? 14 : 2)
  accLines.forEach((l, i) => w.textAt(l, mid, accTop - i * 12, { size: 9, color: [0.4, 0.4, 0.4] }))
  w.y = Math.min(accTop - accLines.length * 12, top - 56) - 6
  return w.bytes()
}
