// Kontrata e vetme që duhet të përmbushë çdo ofrues pagese me kartë.
// Për POK: plotëso lib/providers/pok.ts. Gjithçka tjetër (faturë, aktivizim, email, PDF) është gati.

export interface CheckoutInput {
  invoice: { id: string; number: string; grossCents: number; currency: string; months: number }
  buyerEmail: string
  buyerName: string
  successUrl: string // ku kthehet klienti pas pagesës
  cancelUrl: string  // ku kthehet nëse e anulon
  webhookUrl: string // ku njofton ofruesi rezultatin (server-to-server)
}

export interface CheckoutResult {
  url: string        // adresa e faqes së pagesës ku ridrejtohet klienti
  externalId: string // id e porosisë te ofruesi (ruhet te Invoice.externalId)
}

export interface WebhookResult {
  valid: boolean                 // nënshkrimi/autenticiteti u verifikua
  status?: 'paid' | 'failed' | 'pending'
  invoiceNumber?: string         // numri i faturës që dërguam si referencë (preferohet)
  externalId?: string            // ose id e porosisë së ofruesit
  paidCents?: number             // shuma e paguar (kontrollohet me faturën)
}

export interface PaymentProvider {
  id: 'pok' | 'mock'
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>
  parseWebhook(rawBody: string, headers: Headers): Promise<WebhookResult>
}
