import { describe, it, expect } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { renderInvoicePdf, type InvoicePdfData, type SellerData } from '@/lib/pdf/invoice'
import { renderContractPdf } from '@/lib/pdf/contract'

const inv: InvoicePdfData = {
  number: 'INV-2026-0001', status: 'issued', method: 'bank', months: 12, currency: 'EUR',
  grossCents: 60000, netCents: 50000, vatCents: 10000, vatRate: 20,
  issuedAt: new Date('2026-12-01T10:00:00Z'), dueAt: new Date('2026-12-08T10:00:00Z'), paidAt: null, periodStart: null, periodEnd: null,
  buyerName: 'Ëndrra Çela', buyerEmail: 'endrra@example.al', buyerCompany: 'Çela & Bijtë Sh.p.k.',
  buyerAddress: 'Rruga e Durrësit 12, Tiranë', buyerTaxId: 'L12345678A', buyerCountry: 'Albania',
}
const seller: SellerData = {
  companyName: 'Leads Agent Sh.p.k.', legalAddress: 'Rruga Test 1, Tiranë', taxId: 'K00000000A', email: 'billing@example.com',
  phone: '+355 69 000 0000', website: 'https://example.com', invoiceTitle: 'Proforma Invoice', invoiceNotes: 'Note “quoted” – with dash.',
  bankAccounts: [{ bankName: 'Test Bank', accountHolder: 'Leads Agent Sh.p.k.', iban: 'AL00 0000 0000 0000 0000 0000 0000', swift: 'TESTALTX', currency: 'EUR' }],
}

async function pages(bytes: Uint8Array) {
  return (await PDFDocument.load(bytes)).getPageCount()
}

describe('PDF documents', () => {
  it('renders an unpaid invoice with bank details (Albanian characters ok)', async () => {
    const bytes = await renderInvoicePdf(inv, seller, 'Leads Agent')
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe('%PDF-')
    expect(await pages(bytes)).toBeGreaterThanOrEqual(1)
  })
  it('renders a paid receipt', async () => {
    const bytes = await renderInvoicePdf({ ...inv, status: 'paid', paidAt: new Date(), periodStart: new Date(), periodEnd: new Date('2027-12-01') }, seller, 'Leads Agent')
    expect(bytes.length).toBeGreaterThan(1000)
  })
  it('renders the default contract and a custom template', async () => {
    const extras = { contractTemplate: '', governingLaw: 'the laws of Albania', contractCity: 'Tirana', termsAcceptedAt: new Date(), termsAcceptedIp: '1.2.3.4' }
    const def = await renderContractPdf(inv, seller, extras, 'Leads Agent')
    expect(await pages(def)).toBeGreaterThanOrEqual(2)
    const custom = await renderContractPdf(inv, seller, { ...extras, contractTemplate: '## 1. Test\nHello {{BUYER_NAME}} for {{MONTHS}} months, {{PRICE}}.' }, 'Leads Agent')
    expect(await pages(custom)).toBe(1)
  })
  it('survives emoji / unsupported characters', async () => {
    const bytes = await renderInvoicePdf({ ...inv, buyerName: 'Test 😀 名前' }, seller, 'Leads Agent')
    expect(bytes.length).toBeGreaterThan(1000)
  })
})
