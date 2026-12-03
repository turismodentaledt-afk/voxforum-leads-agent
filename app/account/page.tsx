import { loadPortal } from '@/lib/portal'
import CustomerNav from '@/components/CustomerNav'
import { ChangePasswordForm, ResendVerifyButton } from '@/components/AuthForms'
import { fmt } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

export default async function AccountPage() {
  const { participant: p, locale, ui } = await loadPortal('/account')
  const A = ui.account
  const forever = p.trialEndsAt.getFullYear() >= 2090
  const support = process.env.SUPPORT_EMAIL || ''
  const statusBadge =
    p.status === 'active' ? <span className="badge badge-ok"><span className="dot" />{A.active}</span>
    : p.status === 'pending_payment' ? <span className="badge badge-warn">{A.pending}</span>
    : <span className="badge badge-warn">{A.expired}</span>

  return (
    <>
      <CustomerNav current="account" name={p.name} locale={locale} />
      <main className="page">
        <h1 className="h1" style={{ marginBottom: 20 }}>{A.title}</h1>
        <div className="stack-lg">
          <div className="card stack">
            <h2 className="h2">{A.profile}</h2>
            <div className="kv" style={{ fontSize: 14, gap: 28 }}>
              <span><span className="faint">{A.name}</span><br />{p.name}</span>
              <span><span className="faint">{A.email}</span><br />{p.email}{' '}
                {p.emailVerifiedAt ? <span className="badge badge-ok">{A.verified}</span> : <span className="badge badge-warn">{A.notVerified}</span>}</span>
              {p.phone && <span><span className="faint">{A.phone}</span><br />{p.phone}</span>}
              <span><span className="faint">{A.since}</span><br />{p.createdAt.toISOString().slice(0, 10)}</span>
            </div>
            {!p.emailVerifiedAt && <div><ResendVerifyButton label={ui.leads.resendVerify} /></div>}
          </div>

          <div className="card stack">
            <div className="row-between"><h2 className="h2">{A.plan}</h2>{statusBadge}</div>
            <div className="kv" style={{ fontSize: 14, gap: 28 }}>
              <span><span className="faint">{A.activeUntil}</span><br />{forever ? A.noEnd : p.trialEndsAt.toISOString().slice(0, 10)}</span>
              {p.signupPriceEur != null && <span><span className="faint">{A.price}</span><br />€{p.signupPriceEur}</span>}
            </div>
            <div className="row">
              <a className="btn btn-primary btn-sm" href="/renew">{p.status === 'active' ? A.renewBtn : p.status === 'pending_payment' ? A.payBtn : A.reactivateBtn}</a>
              <a className="btn btn-sm" href="/setup-location">{A.settingsBtn}</a>
            </div>
          </div>

          <div className="card stack" style={{ maxWidth: 520 }}>
            <h2 className="h2">{A.changePw}</h2>
            <ChangePasswordForm T={A} />
          </div>

          <div className="card stack">
            <h2 className="h2">{A.dataTitle}</h2>
            <p className="muted" style={{ fontSize: 13 }}>
              {A.dataText} {support && <a href={`mailto:${support}?subject=${encodeURIComponent('Delete my account ' + p.email)}`}>{fmt(A.dataEmail, { email: support })}</a>}
            </p>
          </div>
        </div>
      </main>
    </>
  )
}
