import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveCustomer } from '@/lib/customer-auth'
import { renderDocuments } from '@/lib/invoices'
import { localeForParticipantId } from '@/lib/locale-db'
import { dict } from '@/lib/i18n'

// Shkarkim PDF për klientin (faturë/kupon ose kontratë). Vetëm pronari i faturës.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const kind = req.nextUrl.searchParams.get('kind') === 'contract' ? 'contract' : 'invoice'
  const who = await resolveCustomer()
  if (!who) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const inv = await prisma.invoice.findUnique({ where: { id } })
  if (!inv || inv.participantId !== who.participantId) return NextResponse.json({ error: 'not found' }, { status: 404 })

  const locale = await localeForParticipantId(inv.participantId)
  const docs = await renderDocuments(inv, locale)
  const T = dict(locale).pdf
  const bytes = kind === 'contract' ? docs.contractPdf : docs.invoicePdf
  const filename = `${kind === 'contract' ? T.fileAgreement : inv.status === 'paid' ? T.fileReceipt : T.fileInvoice}-${inv.number}.pdf`
  return new NextResponse(Buffer.from(bytes), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${filename}"`, 'Cache-Control': 'private, no-store' },
  })
}
