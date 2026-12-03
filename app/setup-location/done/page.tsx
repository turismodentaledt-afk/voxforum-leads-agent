import { loadPortal } from '@/lib/portal'
import CustomerNav from '@/components/CustomerNav'

export default async function DonePage() {
  const { participant: p, locale, ui } = await loadPortal('/setup-location')
  return (
    <>
      <CustomerNav current="settings" name={p.name} locale={locale} />
      <main className="center-page" style={{ minHeight: 'calc(100vh - 56px)' }}>
        <div className="card card-narrow" style={{ textAlign: 'center' }}>
          <h1 className="h1">{ui.setup.doneTitle}</h1>
          <p className="muted" style={{ marginBottom: 16 }}>{ui.setup.doneText}</p>
          <a className="btn btn-primary" href="/my-leads">{ui.nav.leads}</a>
        </div>
      </main>
    </>
  )
}
