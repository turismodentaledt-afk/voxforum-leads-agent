'use client'

import { useState } from 'react'
import { Badge, Panel, Empty, Score, api, dd, daysUntil, initials, type Notify } from '../ui'

const PLATFORM = 2000
const AGENT = 500

export default function Sponsors({ data, refresh, notify }: { data: any; refresh: () => void; notify: Notify }) {
  const [form, setForm] = useState(false)
  const [withAgent, setWithAgent] = useState(true)
  const [open, setOpen] = useState<string | null>(null)

  async function add(fd: FormData) {
    const body = {
      companyName: fd.get('companyName'), contactEmail: fd.get('contactEmail'), hasLeadsIncluded: withAgent,
      yearlyPriceEur: withAgent ? PLATFORM + AGENT : PLATFORM, contractEndsAt: fd.get('contractEndsAt'), notes: fd.get('notes') || undefined,
      website: fd.get('website') || undefined, description: fd.get('description') || undefined, industry: fd.get('industry') || undefined,
      countries: fd.get('countries') || '', targetKeywords: fd.get('targetKeywords') || '', excludedKeywords: fd.get('excludedKeywords') || '',
      agentEnabled: fd.get('agentEnabled') === 'on', maxLeadsPerRun: Number(fd.get('maxLeadsPerRun')) || 3, maxEmailsPerDay: 1, minConfidence: Number(fd.get('minConfidence')) || 60,
    }
    const r = await api('/api/dashboard/sponsors', 'POST', body)
    notify(r.ok ? 'Sponsori u shtua.' : r.data.error || 'Sponsori nuk u shtua — kontrollo fushat.')
    if (r.ok) { setForm(false); refresh() }
  }
  async function patch(s: any, p: Record<string, unknown>) {
    const r = await api(`/api/dashboard/sponsors/${s.id}`, 'PATCH', p)
    notify(r.ok ? 'U ruajt.' : r.data.error || 'Nuk u ruajt.'); if (r.ok) refresh()
  }
  async function del(s: any) {
    if (!confirm(`Fshi sponsorin "${s.companyName}"?`)) return
    const r = await api(`/api/dashboard/sponsors/${s.id}`, 'DELETE')
    notify(r.ok ? 'Sponsori u fshi.' : r.data.error || 'Nuk u fshi.'); if (r.ok) refresh()
  }

  return (
    <div className="stack-lg">
      <div><button className="btn btn-primary" onClick={() => setForm(!form)}>{form ? 'Anulo' : '+ Shto sponsor'}</button></div>
      {form && (
        <Panel title="Sponsor i ri">
          <form action={add} className="stack" style={{ maxWidth: 560 }}>
            <label className="label">Emri i kompanisë<input className="input" name="companyName" required /></label>
            <label className="label">Email kontakti<input className="input" name="contactEmail" type="email" required /></label>
            <label className="label">Faqja<input className="input" name="website" placeholder="kompania.com" /></label>
            <label className="label">Përshkrimi i shërbimit <span className="hint">(më i rëndësishmi — drejton kërkimin)</span><textarea className="textarea" name="description" required /></label>
            <label className="label">Industria<input className="input" name="industry" /></label>
            <label className="label">Qytete / tregje <span className="hint">Qyteti, Vendi ; të ndara me pikëpresje</span><input className="input" name="countries" placeholder="Berlin, Germany; Tirana, Albania" /></label>
            <label className="label">Fjalë kyçe kërkimi<input className="input" name="targetKeywords" /></label>
            <label className="label">Fjalë të përjashtuara<input className="input" name="excludedKeywords" /></label>
            <div className="card" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
              <div style={{ fontSize: 13 }}>Platforma: <strong>€{PLATFORM}/vit</strong></div>
              <label className="row" style={{ fontSize: 13, marginTop: 6 }}><input type="checkbox" checked={withAgent} onChange={(e) => setWithAgent(e.target.checked)} /> + Agjenti i lead-eve (+€{AGENT}/vit)</label>
              <div style={{ fontWeight: 700, marginTop: 8 }}>Totali: €{withAgent ? PLATFORM + AGENT : PLATFORM}/vit</div>
            </div>
            <label className="row" style={{ fontSize: 13 }}><input name="agentEnabled" type="checkbox" defaultChecked /> Agjenti i ndezur që në fillim</label>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <label className="label grow">Max kontakte / ekzekutim<input className="input" name="maxLeadsPerRun" type="number" defaultValue={3} /></label>
              <label className="label grow">Besueshmëria minimale %<input className="input" name="minConfidence" type="number" defaultValue={60} /></label>
            </div>
            <label className="label">Data e mbarimit të kontratës<input className="input" name="contractEndsAt" type="date" required /></label>
            <label className="label">Shënime<textarea className="textarea" name="notes" style={{ minHeight: 60 }} /></label>
            <button className="btn btn-primary" type="submit">Shto sponsorin</button>
          </form>
        </Panel>
      )}

      <Panel flush>
        {data.sponsors.length === 0 ? <Empty>Ende s'ka sponsorë.</Empty> : data.sponsors.map((s: any) => {
          const days = daysUntil(s.contractEndsAt)
          const isOpen = open === s.id
          return (
            <div key={s.id} style={{ borderBottom: '1px solid var(--border)' }}>
              <button className="item-head" onClick={() => setOpen(isOpen ? null : s.id)}>
                <div className="avatar">{initials(s.companyName)}</div>
                <div className="grow">
                  <div className="row wrap"><strong>{s.companyName}</strong><Badge tone={s.agentEnabled ? 'ok' : 'bad'}>Agjenti {s.agentEnabled ? 'i ndezur' : 'i fikur'}</Badge></div>
                  <div className="faint" style={{ fontSize: 12 }}>{s.hasLeadsIncluded ? `€${PLATFORM + AGENT}/vit · platformë + agjent` : `€${PLATFORM}/vit · vetëm platformë`} · {s._count?.leads ?? 0} kontakte</div>
                </div>
                <Badge tone={s.active ? (days < 30 ? 'warn' : 'ok') : 'bad'}>{s.active ? `${days} ditë` : 'skaduar'}</Badge>
              </button>
              {isOpen && (
                <div style={{ padding: '4px 18px 18px' }} className="stack">
                  <p className="muted">{s.description || 'S\'ka përshkrim shërbimi — agjenti nuk kërkon pa të.'}</p>
                  <div className="kv"><span>Fjalë kyçe: {(s.targetKeywords || []).join(', ') || '—'}</span><span>Tregje: {(s.countries || []).join(' · ') || '—'}</span><span>Besueshmëria min: {s.minConfidence}%</span><span>Kontrata deri: {dd(s.contractEndsAt)}</span></div>
                  <div className="row wrap">
                    <button className="btn btn-sm" onClick={() => patch(s, { agentEnabled: !s.agentEnabled })}>{s.agentEnabled ? 'Fik agjentin' : 'Ndiz agjentin'}</button>
                    <button className="btn btn-sm" onClick={() => patch(s, { active: !s.active })}>{s.active ? 'Çaktivizo' : 'Aktivizo'}</button>
                    <button className="btn btn-sm btn-danger" onClick={() => del(s)}>Fshi</button>
                  </div>
                  {(s.leads || []).map((l: any) => (
                    <div key={l.id} className="lead-row"><div className="row-between"><strong>{l.companyName}</strong><Score value={l.confidence} /></div><div className="kv"><span>{l.website}</span></div></div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </Panel>
    </div>
  )
}
