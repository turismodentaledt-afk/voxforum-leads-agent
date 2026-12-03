import { NextRequest, NextResponse } from 'next/server'
import { pokProvider } from '@/lib/providers/pok'
import { completeInvoicePayment } from '@/lib/billing'
import { notifyAdmin } from '@/lib/notify'
import { prisma } from '@/lib/prisma'

// Webhook i POK: verifikimi bëhet te lib/providers/pok.ts (parseWebhook). Këtu vetëm lidhet me faturën.
// Idempotent: POK mund ta dërgojë disa herë njoftimin — reference-i unik s'e aktivizon dy herë.
export async function POST(req: NextRequest) {
  const raw = await req.text()
  const result = await pokProvider.parseWebhook(raw, req.headers)
  if (!result.valid) return NextResponse.json({ error: 'invalid' }, { status: 400 })

  if (result.status === 'paid') {
    const out = await completeInvoicePayment({
      invoiceNumber: result.invoiceNumber,
      provider: 'pok',
      externalId: result.externalId || result.invoiceNumber || 'unknown',
      paidCents: result.paidCents,
    })
    if (!out.ok) {
      const inv = result.invoiceNumber ? await prisma.invoice.findUnique({ where: { number: result.invoiceNumber } }) : null
      await notifyAdmin(inv?.participantId ?? 'unknown', 'error', 'critical', `POK webhook: pagesë e pranuar por s'u aktivizua (${out.reason}). Ref: ${result.invoiceNumber || result.externalId}`)
      // 200 që POK të mos e ri-dërgojë pafund; njoftimi i adminit mbulon rastin.
    }
  }
  return NextResponse.json({ received: true })
}
