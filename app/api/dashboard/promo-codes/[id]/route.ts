import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { active } = await req.json().catch(() => ({}))
  const code = await prisma.promoCode.update({ where: { id }, data: { active: !!active } })
  return NextResponse.json({ code })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await prisma.promoCode.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
