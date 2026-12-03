import { prisma } from '@/lib/prisma'
import { loadPortal } from '@/lib/portal'
import { resolvePrice } from '@/lib/pricing'
import { fmt } from '@/lib/i18n'
import CustomerNav from '@/components/CustomerNav'
import RenewPanel from '@/components/RenewPanel'
import Message from '@/components/Message'
import { getBillingSettings, parseAllowedMonths } from '@/lib/billing-settings'
import { cardPaymentsEnabled } from '@/lib/providers'
import { resolveLocation } from '@/lib/geo'

export const dynamic = 'force-dynamic'

// Faqja e vetme e pagesës: pagesa e parë (pending_payment), rinovimi para kohe, ose riaktivizimi. Kërkon login.
export default async function RenewPage({ searchParams }: { searchParams: Promise<{ code?: string; paid?: string }> }) {
  const { code, paid } = await searchParams
  const { participant: p, locale, ui } = await loadPortal('/renew')
  const R = ui.renew
  if (p.participantType === 'student') return <Message title="—" text="—" />

  const quote = await resolvePrice(code)
  const settings = await getBillingSettings()
  const invoices = await prisma.invoice.findMany({ where: { participantId: p.participantId, status: { in: ['issued', 'paid'] } }, orderBy: { issuedAt: 'desc' }, take: 20 })
  const endsOn = p.trialEndsAt.toISOString().slice(0, 10)
  const forever = p.trialEndsAt.getFullYear() >= 2090
  const first = p.status === 'pending_payment'
  const expired = p.status === 'expired'
  if (forever) return <><CustomerNav current="billing" name={p.name} locale={locale} /><Message title="✓" text={R.noEnd} /></>

  const loc = p.serviceProfile ? resolveLocation(p.serviceProfile) : null

  return (
    <>
      <CustomerNav current="billing" name={p.name} locale={locale} />
      <main className="center-page" style={{ minHeight: 'calc(100vh - 56px)', flexDirection: 'column' }}>
        <div className="card card-narrow">
          <h1 className="h1">{first ? R.titleFirst : expired ? R.titleExpired : R.titleRenew}</h1>
          <p className="muted" style={{ marginBottom: 16 }}>
            {first ? R.subFirst : expired ? fmt(R.subExpired, { date: endsOn }) : fmt(R.subRenew, { date: endsOn })}
          </p>
          {paid === '1' && <div className="alert alert-ok" style={{ marginBottom: 14 }}>{R.paidNotice}</div>}
          {p.serviceProfile && (
            <div className="reason" style={{ marginBottom: 16 }}>
              <strong>{R.looksFor}</strong> {p.serviceProfile.idealCustomer || p.serviceProfile.targetIndustries.join(', ')}
              <br /><span className="faint">{R.in} {loc?.searchName || p.serviceProfile.location}</span>
            </div>
          )}
          <RenewPanel
            T={R}
            initial={{ priceEur: quote.priceEur, standardPriceEur: quote.standardPriceEur, label: quote.label }}
            initialCode={quote.promoCode || ''}
            monthsOptions={parseAllowedMonths(settings.allowedMonths)}
            cardEnabled={cardPaymentsEnabled()}
            email={p.email}
            defaults={{ company: p.billingCompany || '', address: p.billingAddress || '', country: p.billingCountry || loc?.countryName || '', taxId: p.billingTaxId || '' }}
          />
        </div>
        {invoices.length > 0 && (
          <div className="card" style={{ width: '100%', maxWidth: 460, marginTop: 16 }}>
            <h2 className="h2" style={{ marginBottom: 10 }}>{R.invoices}</h2>
            {invoices.map((i) => (
              <div key={i.id} className="lead-row">
                <div className="row-between wrap">
                  <div><strong>{i.number}</strong> <span className="faint">· {i.months}m · €{(i.grossCents / 100).toFixed(2)}</span></div>
                  <span className={`badge ${i.status === 'paid' ? 'badge-ok' : 'badge-warn'}`}>{i.status === 'paid' ? R.paidBadge : R.awaiting}</span>
                </div>
                <div className="row">
                  <a className="btn btn-sm" href={`/api/billing/documents/${i.id}?kind=invoice`}>{i.status === 'paid' ? R.receipt : R.invoice} PDF</a>
                  <a className="btn btn-sm" href={`/api/billing/documents/${i.id}?kind=contract`}>{R.agreement} PDF</a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  )
}
