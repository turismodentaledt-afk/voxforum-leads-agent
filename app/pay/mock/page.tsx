import { prisma } from '@/lib/prisma'
import { verifyMockPayToken } from '@/lib/auth-token'
import { getCardProvider } from '@/lib/providers'
import { formatMoney } from '@/lib/invoice-calc'
import Message from '@/components/Message'
import MockPayButtons from './MockPayButtons'

export const dynamic = 'force-dynamic'

export default async function MockPay({ searchParams }: { searchParams: Promise<{ inv?: string; t?: string }> }) {
  const { inv, t } = await searchParams
  if (getCardProvider()?.id !== 'mock') return <Message title="Not available" text="The test payment page is disabled." />
  const invoiceId = await verifyMockPayToken(t)
  if (!invoiceId || invoiceId !== inv) return <Message title="Invalid link" text="This test payment link is invalid or expired." />
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } })
  if (!invoice) return <Message title="Not found" text="Invoice not found." />

  return (
    <main className="center-page">
      <div className="card card-narrow stack">
        <span className="badge badge-warn" style={{ width: 'fit-content' }}>TEST PAYMENT PAGE — no real money</span>
        <h1 className="h1" style={{ marginBottom: 0 }}>Pay {formatMoney(invoice.grossCents, invoice.currency)}</h1>
        <p className="muted">Invoice {invoice.number} · {invoice.months} month(s)</p>
        <MockPayButtons token={t!} />
      </div>
    </main>
  )
}
