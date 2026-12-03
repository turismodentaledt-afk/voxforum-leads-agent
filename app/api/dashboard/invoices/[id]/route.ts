import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { renderDocuments } from '@/lib/invoices'
import { logAdminAction } from '@/lib/audit'

// Admin: shkarko PDF (GET ?kind=invoice|contract) ose anulo një faturë të papaguar (POST {action:'void'}).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const inv = await prisma.invoice.findUnique({ where: { id } })
  if (!inv) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const docs = await renderDocuments(inv)
  const contract = req.nextUrl.searchParams.get('kind') === 'contract'
  return new NextResponse(Buffer.from(contract ? docs.contractPdf : docs.invoicePdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${contract ? 'Agreement' : 'Invoice'}-${inv.number}.pdf"` },
  })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { action } = await req.json().catch(() => ({}))
  const inv = await prisma.invoice.findUnique({ where: { id } })
  if (!inv) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (action === 'void') {
    if (inv.status === 'paid') return NextResponse.json({ error: 'A paid invoice cannot be voided' }, { status: 400 })
    await prisma.invoice.update({ where: { id }, data: { status: 'void' } })
    await logAdminAction('invoice_voided', inv.number)
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
