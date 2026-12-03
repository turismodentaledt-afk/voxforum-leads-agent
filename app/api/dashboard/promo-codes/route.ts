import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAdminAction } from '@/lib/audit'

export async function GET() {
  return NextResponse.json({ codes: await prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } }) })
}

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}))
  const code = String(b.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
  const priceEur = Math.round(Number(b.priceEur))
  if (code.length < 3 || code.length > 30) return NextResponse.json({ error: 'Code must be 3-30 letters/numbers' }, { status: 400 })
  if (!(priceEur > 0)) return NextResponse.json({ error: 'Price must be positive' }, { status: 400 })
  const maxUses = b.maxUses ? Math.round(Number(b.maxUses)) : null
  const expiresAt = b.expiresAt ? new Date(`${b.expiresAt}T23:59:59`) : null
  try {
    const created = await prisma.promoCode.create({ data: { code, priceEur, maxUses, expiresAt, note: b.note || null } })
    await logAdminAction('promo_code_created', `${code} -> €${priceEur}${maxUses ? `, max ${maxUses} uses` : ''}`)
    return NextResponse.json({ code: created })
  } catch {
    return NextResponse.json({ error: 'This code already exists' }, { status: 409 })
  }
}
