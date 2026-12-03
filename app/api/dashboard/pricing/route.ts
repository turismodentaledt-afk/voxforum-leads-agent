import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getPricingSettings } from '@/lib/pricing'
import { logAdminAction } from '@/lib/audit'

export async function GET() {
  return NextResponse.json({ pricing: await getPricingSettings() })
}

// Ndrysho çmimin standard / promocionin (mbrohet nga middleware: vetëm admini).
export async function PUT(req: NextRequest) {
  const b = await req.json().catch(() => ({}))
  const standardPriceEur = Math.round(Number(b.standardPriceEur))
  const promoPriceEur = b.promoPriceEur === '' || b.promoPriceEur == null ? null : Math.round(Number(b.promoPriceEur))
  if (!(standardPriceEur > 0 && standardPriceEur < 100000)) {
    return NextResponse.json({ error: 'Standard price must be a positive number' }, { status: 400 })
  }
  if (promoPriceEur != null && !(promoPriceEur > 0 && promoPriceEur <= standardPriceEur)) {
    return NextResponse.json({ error: 'Promo price must be positive and not higher than the standard price' }, { status: 400 })
  }
  const promoEndsAt = b.promoEndsAt ? new Date(`${b.promoEndsAt}T23:59:59`) : null
  if (promoEndsAt && isNaN(promoEndsAt.getTime())) return NextResponse.json({ error: 'Invalid end date' }, { status: 400 })

  const pricing = await prisma.pricingSettings.upsert({
    where: { id: 'singleton' },
    create: { id: 'singleton', standardPriceEur, promoPriceEur, promoActive: !!b.promoActive, promoLabel: b.promoLabel || null, promoEndsAt },
    update: { standardPriceEur, promoPriceEur, promoActive: !!b.promoActive, promoLabel: b.promoLabel || null, promoEndsAt },
  })
  await logAdminAction('pricing_updated', `standard €${standardPriceEur}, promo ${pricing.promoActive ? `€${promoPriceEur} (${pricing.promoLabel || 'no label'})` : 'off'}`)
  return NextResponse.json({ pricing })
}
