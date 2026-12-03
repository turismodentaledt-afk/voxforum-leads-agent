'use client'

import { useMemo, useState } from 'react'
import { Badge, Score, Panel, Empty, api, dt, dd, daysUntil, initials, eur, type Notify } from '../ui'

const STATUS: Record<string, { label: string; tone: any }> = {
  active: { label: 'Aktiv', tone: 'ok' }, pending_payment: { label: 'Pret pagesën', tone: 'warn' }, expired: { label: 'I skaduar', tone: 'warn' },
}
const LANG: Record<string, string> = { en: 'EN', sq: 'SQ', de: 'DE', it: 'IT' }
const OUTCOME: Record<string, string> = { converted: 'Konvertuar', relevant: 'Relevant', not_relevant: 'Jo relevant', no_response: 'Pa përgjigje' }

export default function Customers({ data, refresh, notify }: { data: any; refresh: () => void; notify: Notify }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [type, setType] = useState('all')
  const [open, setOpen] = useState<string | null>(null)
  const [leads, setLeads] = useState<Record<string, any[]>>({})
  const [tab, setTab] = useState<'leads' | 'profile' | 'billing'>('leads')

  const rows = useMemo(() => data.customers.filter((c: any) => {
    const s = q.toLowerCase()
    return (!s || c.name?.toLowerCase().includes(s) || c.email?.toLowerCase().includes(s)) &&
      (status === 'all' || c.status === status) && (type === 'all' || (c.participantType || 'business') === type)
  }), [data.customers, q, status, type])

  async function toggle(c: any) {
    const next = open === c.participantId ? null : c.participantId
    setOpen(next); setTab('leads')
    if (next && !leads[next]) {
      const r = await api(`/api/dashboard/participants/${encodeURIComponent(next)}/leads`)
      if (r.ok) setLeads((p) => ({ ...p, [next]: r.data.leads }))
    }
  }

  async function markPaid(c: any) {
    const inv = data.invoices.find((i: any) => i.participantId === c.participantId && i.status === 'issued')
    if (inv) {
      if (!confirm(`Konfirmo që ke marrë ${eur(inv.grossCents)} për faturën ${inv.number}? Aktivizon ${inv.months} muaj dhe i dërgon klientit kuponin + kontratën.`)) return
      const r = await api('/api/dashboard/activate-subscription', 'POST', { participantId: c.participantId, invoiceId: inv.id })
      notify(r.ok ? 'Pagesa u shënua — qasja u aktivizua.' : r.data.error || 'Nuk u aktivizua.'); if (r.ok) refresh(); return
    }
    const input = prompt(`${c.name} nuk ka faturë të hapur. Shuma e marrë (€) për të aktivizuar 12 muaj manualisht:`, String(c.signupPriceEur ?? data.pricing.standardPriceEur))
    if (input === null) return
    const amount = Number(input)
    if (!Number.isFinite(amount) || amount < 0) { notify('Shuma nuk është e vlefshme.'); return }
    const r = await api('/api/dashboard/activate-subscription', 'POST', { participantId: c.participantId, amountEur: amount })
    notify(r.ok ? 'Qasja u aktivizua.' : r.data.error || 'Nuk u aktivizua.'); if (r.ok) refresh()
  }

  async function invite(c: any) {
    if (!confirm(`Dërgo ${c.name} një email për të vendosur fjalëkalimin?`)) return
    const r = await api('/api/dashboard/invite', 'POST', { participantId: c.participantId })
    notify(r.ok ? 'Ftesa u dërgua.' : r.data.error || 'Ftesa nuk u dërgua.')
  }

  return (
    <div className="stack-lg">
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <input className="input" style={{ maxWidth: 260 }} placeholder="Kërko emër ose email…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="select" style={{ width: 170 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Të gjitha statuset</option><option value="active">Aktivë</option><option value="pending_payment">Presin pagesën</option><option value="expired">Të skaduar</option>
        </select>
        <select className="select" style={{ width: 150 }} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">Të gjithë llojet</option><option value="business">Biznese</option><option value="student">Studentë</option>
        </select>
        <span className="faint" style={{ alignSelf: 'center', fontSize: 12 }}>{rows.length} nga {data.customers.length}</span>
      </div>

      <Panel flush>
        {rows.length === 0 ? <Empty>Asnjë klient nuk përputhet.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Klienti</th><th>Statusi</th><th>Qasja deri</th><th>Vendi / gjuha</th><th>Kontakte</th><th>Score</th><th></th></tr></thead>
              <tbody>
                {rows.map((c: any) => {
                  const st = STATUS[c.status] || { label: c.status, tone: '' }
                  const days = daysUntil(c.trialEndsAt)
                  const forever = new Date(c.trialEndsAt).getFullYear() >= 2090
                  const isOpen = open === c.participantId
                  return (
                    <>
                      <tr key={c.id} className="clickable" onClick={() => toggle(c)}>
                        <td><div className="row"><div className="avatar">{c.participantType === 'student' ? '🎓' : initials(c.name)}</div><div><strong>{c.name}</strong><div className="faint" style={{ fontSize: 12 }}>{c.email}</div></div></div></td>
                        <td><div className="row wrap"><Badge tone={st.tone}>{st.label}</Badge>{c.source === 'direct' && <Badge tone="brand">direkt</Badge>}{!c.hasPassword && <Badge>pa fjalëkalim</Badge>}</div></td>
                        <td>{c.status === 'pending_payment' ? <span className="faint">—</span> : forever ? 'Pa afat' : <>{dd(c.trialEndsAt)} <span className="faint">({days >= 0 ? `${days}d` : 'skaduar'})</span></>}{c.signupPriceEur != null && <div className="faint" style={{ fontSize: 12 }}>€{c.signupPriceEur}</div>}</td>
                        <td>{c.place || <span className="faint">s'ka vendosur</span>} <Badge>{LANG[c.language] || c.language}</Badge></td>
                        <td>{c.stats.totalLeads}{c.stats.converted > 0 && <span className="text-ok"> · {c.stats.converted} konv.</span>}</td>
                        <td><Score value={c.stats.avgScore} /></td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <div className="row" style={{ justifyContent: 'flex-end' }}>
                            {c.participantType !== 'student' && (c.status === 'pending_payment' || c.status === 'expired') && <button className="btn btn-primary btn-sm" onClick={() => markPaid(c)}>Shëno si paguar</button>}
                            {c.participantType !== 'student' && c.status === 'active' && !forever && days <= 60 && <button className="btn btn-sm" onClick={() => markPaid(c)}>Rinovo +</button>}
                            {!c.hasPassword && <button className="btn btn-sm" onClick={() => invite(c)}>✉️ Fto</button>}
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr key={`${c.id}-d`}><td colSpan={7} style={{ background: 'var(--surface-2)', padding: 0 }}>
                          <div style={{ padding: 18 }}>
                            <div className="subtabs">
                              {(['leads', 'profile', 'billing'] as const).map((t) => <button key={t} className={`subtab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t === 'leads' ? `Kontaktet (${c.stats.totalLeads})` : t === 'profile' ? 'Profili' : 'Faturimi'}</button>)}
                            </div>
                            {tab === 'leads' && <LeadsList leads={leads[c.participantId]} />}
                            {tab === 'profile' && (
                              <div className="stack" style={{ fontSize: 13 }}>
                                <div><strong>Shërbimi:</strong> {c.serviceProfile?.serviceSummary || '—'}</div>
                                <div><strong>Klienti ideal:</strong> {c.serviceProfile?.idealCustomer || '—'}</div>
                                <div><strong>Industritë:</strong> {(c.serviceProfile?.targetIndustries || []).join(', ') || '—'}</div>
                                <div><strong>Vendi i kërkimit:</strong> {c.place || '—'} · <strong>Gjuha:</strong> {LANG[c.language]}{c.locale ? '' : ' (automatike)'}</div>
                                <div><strong>Email i verifikuar:</strong> {c.emailVerifiedAt ? dd(c.emailVerifiedAt) : 'jo'} · <strong>Telefon:</strong> {c.phone || '—'}</div>
                                <div><strong>Kërkimi i fundit:</strong> {dt(c.lastDailyProcessedAt)}</div>
                              </div>
                            )}
                            {tab === 'billing' && <CustomerBilling c={c} data={data} />}
                          </div>
                        </td></tr>
                      )}
                    </>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )

  function LeadsList({ leads }: { leads?: any[] }) {
    if (!leads) return <span className="faint">Duke ngarkuar…</span>
    if (leads.length === 0) return <span className="faint">Ende s'ka kontakte.</span>
    return (
      <div>
        {leads.map((l) => (
          <div key={l.id} className="lead-row">
            <div className="row-between wrap"><strong>{l.jobTitle || l.companyName}{l.jobTitle ? <span className="muted"> — {l.companyName}</span> : null}</strong><Score value={l.confidence} /></div>
            <div className="kv"><span>{l.website}</span>{l.contactEmail && <span>✉️ {l.contactEmail}</span>}{l.agentContactRequested && <Badge tone="info">kontaktuar</Badge>}
              {l.feedback && <Badge tone="info">{OUTCOME[l.feedback.outcome] || l.feedback.outcome}</Badge>}
              {l.replyClassification && <Badge tone={l.replyClassification === 'positive' ? 'ok' : l.replyClassification === 'negative' ? 'bad' : ''}>përgjigje: {l.replyClassification === 'positive' ? 'pozitive' : l.replyClassification === 'negative' ? 'negative' : 'neutrale'}</Badge>}
              <span className="faint">{dt(l.sentAt)}</span></div>
            {l.reasonMatched && !l.jobTitle && <div className="reason">{l.reasonMatched}</div>}
          </div>
        ))}
      </div>
    )
  }
}

function CustomerBilling({ c, data }: { c: any; data: any }) {
  const inv = data.invoices.filter((i: any) => i.participantId === c.participantId)
  const pay = data.payments.filter((p: any) => p.participantId === c.participantId)
  if (!inv.length && !pay.length) return <span className="faint">Asnjë faturë apo pagesë për këtë klient.</span>
  return (
    <div className="stack">
      {inv.map((i: any) => (
        <div key={i.id} className="row-between wrap">
          <span><strong>{i.number}</strong> · {eur(i.grossCents)} · {i.months} muaj · {i.method === 'card' ? 'kartë' : 'bankë'}</span>
          <span className="row"><Badge tone={i.status === 'paid' ? 'ok' : i.status === 'void' ? '' : 'warn'}>{i.status === 'paid' ? 'paguar' : i.status === 'void' ? 'anuluar' : 'në pritje'}</Badge>
            <a className="btn btn-sm" href={`/api/dashboard/invoices/${i.id}?kind=invoice`} target="_blank">Faturë</a>
            <a className="btn btn-sm" href={`/api/dashboard/invoices/${i.id}?kind=contract`} target="_blank">Kontratë</a></span>
        </div>
      ))}
      {pay.map((p: any) => <div key={p.id} className="faint" style={{ fontSize: 12 }}>Pagesë €{p.amountEur} · {p.months} muaj · {p.provider} · {dt(p.createdAt)} · qasje deri {dd(p.periodEnd)}</div>)}
    </div>
  )
}
