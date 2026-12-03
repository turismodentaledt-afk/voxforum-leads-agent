import { signMockPayToken } from '../auth-token'
import type { CheckoutInput, CheckoutResult, PaymentProvider, WebhookResult } from './types'

// Ofrues SIMULUES për testim lokal/staging: "faqja e pagesës" është /pay/mock, ku shtyp Paid/Failed.
// Kalon nga i njëjti kod si pagesa reale (faturë -> aktivizim -> email me PDF).
// Në production çaktivizohet, përveç nëse vendos ALLOW_MOCK_PAYMENTS=true (p.sh. staging).
export const mockProvider: PaymentProvider = {
  id: 'mock',
  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
    const token = await signMockPayToken(input.invoice.id)
    return { url: `${appUrl}/pay/mock?inv=${encodeURIComponent(input.invoice.id)}&t=${encodeURIComponent(token)}`, externalId: `mock_${input.invoice.number}` }
  },
  async parseWebhook(): Promise<WebhookResult> {
    return { valid: false } // mock s'përdor webhook; /api/pay/mock thërret drejtpërdrejt
  },
}
