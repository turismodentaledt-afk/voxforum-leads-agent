import type { CheckoutInput, CheckoutResult, PaymentProvider, WebhookResult } from './types'

// ============================================================================
// POK BUSINESS — KËTU PLOTËSON TI sipas dokumentacionit API të POK.
// Dy funksione, asgjë tjetër nuk duhet prekur:
//
//   1) createCheckout(input)  -> krijon porosinë te POK dhe kthen { url, externalId }
//   2) parseWebhook(raw, headers) -> verifikon njoftimin e POK dhe kthen statusin
//
// Variablat (Vercel): POK_BASE_URL, POK_KEY_ID, POK_KEY_SECRET, POK_WEBHOOK_SECRET
// (emrat i ndryshon lirshëm sipas asaj që kërkon POK). Shuma jepet në input.invoice.grossCents (cent EUR).
// SHËNIM: referenca që i dërgon POK-ut duhet të jetë input.invoice.number — kështu webhook-u e lidh pagesën.
// Dokumentacioni hap-pas-hapi: docs/POK_INTEGRATION.md
// ============================================================================

export function pokConfigured(): boolean {
  return !!(process.env.POK_BASE_URL && process.env.POK_KEY_ID && process.env.POK_KEY_SECRET)
}

export const pokProvider: PaymentProvider = {
  id: 'pok',

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    if (!pokConfigured()) throw new Error('POK is not configured (POK_BASE_URL / POK_KEY_ID / POK_KEY_SECRET)')

    // ---- TODO (1): autentikimi te POK sipas dokumentacionit (p.sh. login me key id + secret -> token) ----
    // const base = process.env.POK_BASE_URL!
    // const auth = await fetch(`${base}/<AUTH_PATH>`, { method: 'POST', headers: {'Content-Type':'application/json'},
    //   body: JSON.stringify({ keyId: process.env.POK_KEY_ID, keySecret: process.env.POK_KEY_SECRET }) })
    // const { accessToken } = await auth.json()

    // ---- TODO (2): krijimi i porosisë; map-o fushat sipas dokumentacionit ----
    // const amount = input.invoice.grossCents / 100            // ose në cent, sipas POK
    // const res = await fetch(`${base}/<ORDER_PATH>`, { method: 'POST',
    //   headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     amount, currency: input.invoice.currency,
    //     reference: input.invoice.number,                      // <- e rëndësishme
    //     description: `Invoice ${input.invoice.number}`,
    //     customerEmail: input.buyerEmail,
    //     redirectUrl: input.successUrl, cancelUrl: input.cancelUrl, webhookUrl: input.webhookUrl,
    //   }) })
    // const data = await res.json()
    // return { url: data.<PAYMENT_URL_FIELD>, externalId: String(data.<ORDER_ID_FIELD>) }

    throw new Error('POK adapter not implemented yet — complete createCheckout() in lib/providers/pok.ts')
  },

  async parseWebhook(rawBody: string, headers: Headers): Promise<WebhookResult> {
    // ---- TODO (3): verifiko autenticitetin (nënshkrim HMAC në header, ose rithirrje e API-së së statusit) ----
    // const signature = headers.get('<SIGNATURE_HEADER>')
    // const expected = hmacSha256(process.env.POK_WEBHOOK_SECRET!, rawBody)
    // if (!timingSafeEqual(signature, expected)) return { valid: false }
    //
    // ---- TODO (4): lexo payload-in dhe kthe rezultatin ----
    // const body = JSON.parse(rawBody)
    // return {
    //   valid: true,
    //   status: body.<STATUS_FIELD> === '<PAID_VALUE>' ? 'paid' : body.<STATUS_FIELD> === '<FAILED_VALUE>' ? 'failed' : 'pending',
    //   invoiceNumber: body.<REFERENCE_FIELD>,
    //   externalId: String(body.<ORDER_ID_FIELD>),
    //   paidCents: Math.round(Number(body.<AMOUNT_FIELD>) * 100),
    // }
    void rawBody; void headers
    return { valid: false }
  },
}
