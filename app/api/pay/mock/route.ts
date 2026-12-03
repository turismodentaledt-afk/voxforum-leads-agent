import { NextRequest, NextResponse } from 'next/server'
import { verifyMockPayToken } from '@/lib/auth-token'
import { getCardProvider } from '@/lib/providers'
import { completeInvoicePayment } from '@/lib/billing'
import { prisma } from '@/lib/prisma'

// VETËM për ofruesin "mock" (testim). Simulon rezultatin e pagesës.
export async function POST(req: NextRequest) {
  if (getCardProvider()?.id !== 'mock') return NextResponse.json({ error: 'not available' }, { status: 404 })
  const { t, outcome } = await req.json().catch(() => ({}))
  const invoiceId = await verifyMockPayToken(t)
  if (!invoiceId) return NextResponse.json({ error: 'invalid or expired' }, { status: 400 })

  if (outcome === 'paid') {
    const inv = await prisma.invoice.findUnique({ where: { id: invoiceId } })
    if (!inv) return NextResponse.json({ error: 'invoice not found' }, { status: 404 })
    const r = await completeInvoicePayment({ invoiceId, provider: 'mock', externalId: `mock_${inv.number}`, paidCents: inv.grossCents })
    return NextResponse.json({ ok: r.ok, redirect: '/renew?paid=1' })
  }
  return NextResponse.json({ ok: true, redirect: '/renew' })
}
