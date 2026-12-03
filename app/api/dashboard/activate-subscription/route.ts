import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { activateAccess, completeInvoicePayment } from '@/lib/billing'

// "Mark as paid" — pagesa me bankë u pa në llogari.
//  • Nëse klienti ka faturë të hapur (ose jepet invoiceId) -> faturë e paguar, periudha sipas faturës, email me kuponin + kontratën.
//  • Përndryshe (pagesë pa faturë, p.sh. cash) -> aktivizim manual për "months" (default 12) me shumën "amountEur".
export async function POST(req: NextRequest) {
  const { participantId, invoiceId, amountEur, months } = await req.json().catch(() => ({}))
  if (!participantId) return NextResponse.json({ error: 'missing participantId' }, { status: 400 })

  const participant = await prisma.trialParticipant.findUnique({ where: { participantId } })
  if (!participant) return NextResponse.json({ error: 'participant not found' }, { status: 404 })

  const open = invoiceId
    ? await prisma.invoice.findUnique({ where: { id: invoiceId } })
    : await prisma.invoice.findFirst({ where: { participantId, status: 'issued' }, orderBy: { issuedAt: 'desc' } })

  if (open && open.participantId === participantId && open.status === 'issued') {
    const r = await completeInvoicePayment({ invoiceId: open.id, provider: 'manual', externalId: `manual_${open.number}` })
    if (!r.ok) return NextResponse.json({ error: r.reason || 'activation failed' }, { status: 500 })
    return NextResponse.json({ ok: true, invoice: open.number })
  }

  const amount = Number.isFinite(Number(amountEur)) && Number(amountEur) >= 0 ? Math.round(Number(amountEur)) : participant.signupPriceEur ?? 0
  const result = await activateAccess({
    participantId, amountEur: amount, provider: 'manual', reference: `manual:${crypto.randomUUID()}`,
    months: Number(months) > 0 ? Number(months) : 12, promoCode: participant.promoCode,
  })
  if (!result.ok) return NextResponse.json({ error: 'activation failed' }, { status: 500 })
  return NextResponse.json({ ok: true, nextRenewal: result.periodEnd })
}
