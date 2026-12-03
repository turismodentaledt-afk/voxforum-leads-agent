import { prisma } from '@/lib/prisma'
import { signLeadToken } from '@/lib/auth-token'
import { loadPortal } from '@/lib/portal'
import { fmt, daysText } from '@/lib/i18n'
import CustomerNav from '@/components/CustomerNav'
import { ResendVerifyButton } from '@/components/AuthForms'
import StudentStopControls from './StudentStopControls'

export const dynamic = 'force-dynamic'

function Score({ value }: { value: number }) {
  const cls = value >= 80 ? 'score-high' : value < 70 ? 'score-low' : ''
  return (
    <span className={`score ${cls}`}>
      <span className="score-bar"><span style={{ width: `${value}%` }} /></span>
      {value}%
    </span>
  )
}

export default async function MyLeadsPage() {
  const { participant: base, locale, ui } = await loadPortal('/my-leads')
  const L = ui.leads
  const participant = await prisma.trialParticipant.findUnique({
    where: { participantId: base.participantId },
    include: { serviceProfile: true, leads: { include: { feedback: true }, orderBy: { sentAt: 'desc' } } },
  })
  if (!participant) return null
  const total = participant.leads.length

  if (participant.participantType === 'student') {
    return (
      <>
        <CustomerNav current="leads" name={participant.name} locale={locale} />
        <main className="page">
          <h1 className="h1">{L.matchesTitle}</h1>
          <p className="muted" style={{ marginBottom: 20 }}>{participant.name} · {participant.serviceProfile?.serviceSummary}</p>
          <div className="stack">
            {participant.leads.map((l) => (
              <div key={l.id} className="card">
                <strong>{l.jobTitle || L.untitled}</strong>
                <div className="muted">{l.companyName}</div>
                {l.jobPostedAt && <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>{fmt(L.posted, { when: l.jobPostedAt })}</div>}
                <a className="btn btn-primary btn-sm" style={{ marginTop: 10 }} href={l.website}>{L.apply}</a>
              </div>
            ))}
            {total === 0 && <div className="empty">{L.searching}</div>}
          </div>
          <StudentStopControls alreadyStopped={!!participant.jobSearchStoppedAt} stopReason={participant.jobSearchStopReason} contributionUrl={process.env.CONTRIBUTION_URL || null} T={L} />
        </main>
      </>
    )
  }

  const converted = participant.leads.filter((l) => l.feedback?.outcome === 'converted').length
  const replies = participant.leads.filter((l) => l.replyClassification === 'positive').length
  const daysLeft = Math.max(0, Math.ceil((participant.trialEndsAt.getTime() - Date.now()) / 86_400_000))
  const leadTokens = await Promise.all(participant.leads.map((l) => signLeadToken(l.id)))
  const forever = participant.trialEndsAt.getFullYear() >= 2090
  const pending = participant.status === 'pending_payment'
  const expired = participant.status === 'expired'
  const showRenew = !forever && (pending || expired || daysLeft <= 60)

  return (
    <>
      <CustomerNav current="leads" name={participant.name} locale={locale} />
      <main className="page">
        {!participant.emailVerifiedAt && (
          <div className="alert alert-warn" style={{ marginBottom: 16 }}>
            <div className="row-between wrap"><span>{fmt(L.verify, { email: participant.email })}</span><ResendVerifyButton label={L.resendVerify} /></div>
          </div>
        )}
        {showRenew && (
          <div className={`alert ${pending || expired ? 'alert-warn' : 'alert-ok'}`} style={{ marginBottom: 16 }}>
            <div className="row-between wrap">
              <span>
                {pending && L.payToStart}
                {expired && L.ended}
                {!pending && !expired && fmt(L.endsOn, { date: participant.trialEndsAt.toISOString().slice(0, 10), days: daysText(locale, daysLeft) })}
              </span>
              <a className="btn btn-primary btn-sm" href="/renew">{pending ? L.pay : expired ? L.reactivate : L.renew}</a>
            </div>
          </div>
        )}
        <div className="row-between" style={{ marginBottom: 4 }}>
          <h1 className="h1" style={{ marginBottom: 0 }}>{L.title}</h1>
          <a className="btn btn-sm" href="/setup-location">⚙️ {L.settingsBtn}</a>
        </div>
        <p className="muted" style={{ marginBottom: 20 }}>{participant.name} · {participant.serviceProfile?.serviceSummary}</p>

        <div className="stats">
          <div className="stat"><div className="stat-value">{total}</div><div className="stat-label">{L.statLeads}</div></div>
          <div className="stat"><div className="stat-value">{replies}</div><div className="stat-label">{L.statReplies}</div></div>
          <div className="stat"><div className="stat-value">{converted}</div><div className="stat-label">{L.statConverted}</div></div>
          <div className="stat"><div className="stat-value">{participant.status === 'active' && !forever ? daysLeft : '—'}</div><div className="stat-label">{participant.status === 'active' ? L.statDays : L.statDone}</div></div>
        </div>

        <div className="stack">
          {participant.leads.map((l, i) => (
            <div key={l.id} className="card">
              <div className="row-between wrap">
                <div className="grow">
                  <strong style={{ fontSize: 15 }}>{l.companyName}</strong>
                  <div><a href={`https://${l.website}`} className="faint" style={{ fontSize: 13 }}>{l.website}</a></div>
                </div>
                {l.confidence != null && <Score value={l.confidence} />}
              </div>
              <div className="reason" style={{ marginTop: 10 }}>{l.reasonMatched}</div>
              <div className="kv" style={{ marginTop: 10 }}>
                {l.contactEmail && <span>✉️ {l.contactEmail}</span>}
                {l.contactPhone && <span>📞 {l.contactPhone}</span>}
                {!l.contactEmail && !l.contactPhone && <span className="faint">{L.noContact}</span>}
              </div>
              <div className="row wrap" style={{ marginTop: 12 }}>
                {l.feedback && <span className="badge badge-info">{L.feedbackLabel}: {l.feedback.outcome}</span>}
                {l.replyClassification === 'positive' && <span className="badge badge-ok">🎯 {L.positive}</span>}
                {l.replyClassification === 'negative' && <span className="badge badge-bad">{L.declined}</span>}
                {l.replyClassification === 'neutral' && <span className="badge">💬 {L.replied}</span>}
                <span className="grow" />
                {l.contactEmail && !l.agentContactRequested && <a className="btn btn-primary btn-sm" href={`/agent-contact?t=${leadTokens[i]}`}>{L.contactBtn}</a>}
                {l.agentContactRequested && <span className="faint" style={{ fontSize: 13 }}>✅ {L.contacted}</span>}
                {!l.feedback && <a className="btn btn-sm" href={`/feedback?t=${leadTokens[i]}`}>{L.feedbackBtn}</a>}
              </div>
            </div>
          ))}
          {total === 0 && <div className="empty">{L.empty}</div>}
        </div>
      </main>
    </>
  )
}
