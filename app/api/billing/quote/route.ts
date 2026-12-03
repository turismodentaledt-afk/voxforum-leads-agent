import { NextRequest, NextResponse } from 'next/server'
import { resolvePrice } from '@/lib/pricing'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

// Çmimi aktual (me kod opsional) — për faqen publike dhe /renew.
export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(`quote:${getClientIp(req)}`, 40, 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'too many requests' }, { status: 429 })
  const { code } = await req.json().catch(() => ({}))
  const q = await resolvePrice(typeof code === 'string' ? code : '')
  return NextResponse.json({
    priceEur: q.priceEur, standardPriceEur: q.standardPriceEur, kind: q.kind, label: q.label,
    codeError: q.codeError, promoEndsAt: q.promoEndsAt,
  })
}
