'use client'

import { useState } from 'react'
import { Badge, Panel, Empty, HumanError, api, dt, type Notify } from '../ui'

const STATUS: Record<string, { label: string; tone: any }> = {
  COMPLETED: { label: 'Përfunduar', tone: 'ok' }, FAILED: { label: 'Dështoi', tone: 'bad' }, RUNNING: { label: 'Në punë', tone: 'warn' }, CANCELLED: { label: 'Ndërprerë', tone: '' },
}

export default function Runs({ data, refresh, notify, runNow, busyRun }: { data: any; refresh: () => void; notify: Notify; runNow: () => void; busyRun: boolean }) {
  const [open, setOpen] = useState<string | null>(null)

  async function cancel(id: string) {
    if (!confirm('Ndalo këtë ekzekutim? Ndalon brenda pak sekondash.')) return
    const r = await api(`/api/dashboard/runs/${id}/cancel`, 'POST')
    notify(r.ok ? 'Kërkesa për ndalim u dërgua.' : r.data.error || 'Nuk u ndal.'); refresh()
  }

  return (
    <div className="stack-lg">
      <Panel
        title="Ekzekutimi i agjentit"
        action={<button className="btn btn-primary btn-sm" onClick={runNow} disabled={busyRun || data.pendingToday === 0}>{busyRun ? 'Po nis…' : 'Ekzekuto tani'}</button>}
      >
        <p className="muted" style={{ fontSize: 13 }}>
          Agjenti xhiron automatikisht çdo ditë në 06:00 UTC dhe vazhdon vetë në grupe deri sa përfundojnë të gjithë klientët.
          {data.pendingToday > 0 ? ` Tani ${data.pendingToday} klientë janë ende pa u përpunuar sot.` : ' Të gjithë klientët aktivë janë përpunuar sot.'}
          {data.settings.testMode && ' Modaliteti TEST është aktiv: email-et shkojnë te adresa jote e testit.'}
        </p>
      </Panel>

      <Panel flush>
        {data.runs.length === 0 ? <Empty>Ende s'ka ekzekutime.</Empty> : data.runs.map((r: any) => {
          const owner = r.sponsor?.companyName || r.participant?.name || '—'
          const st = STATUS[r.status] || { label: r.status, tone: '' }
          const isOpen = open === r.id
          return (
            <div key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
              <button className="item-head" onClick={() => setOpen(isOpen ? null : r.id)}>
                <span style={{ fontSize: 18 }}>{r.sourceType === 'SPONSOR_DAILY' ? '💼' : r.sourceType === 'STUDENT_JOB_SEARCH' ? '🎓' : '🎤'}</span>
                <div className="grow">
                  <div className="row wrap"><strong>{owner}</strong><Badge tone={st.tone}>{st.label}</Badge></div>
                  <div className="faint" style={{ fontSize: 12 }}>
                    {dt(r.startedAt)} · {r.durationMs ? `${(r.durationMs / 1000).toFixed(0)} sek` : '—'} · {r.qualifiedCount} kontakte të pranuara · {r.rejectedCount} të refuzuara
                  </div>
                  {r.status === 'FAILED' && r.human && <div className="text-bad" style={{ fontSize: 12.5, marginTop: 2 }}>{r.human.title}</div>}
                </div>
                {r.status === 'RUNNING' && <span className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); cancel(r.id) }}>⏹ Ndalo</span>}
              </button>
              {isOpen && (
                <div style={{ padding: '4px 18px 18px' }} className="stack">
                  {r.human && <HumanError human={r.human} raw={r.error} />}
                  {r.summary?.length > 0 && <div className="stack" style={{ gap: 4, fontSize: 13 }}>{r.summary.map((l: string, i: number) => <div key={i}>• {l}</div>)}</div>}
                  <div>
                    <div className="eyebrow" style={{ margin: '4px 0 6px' }}>Kërkimet e bëra</div>
                    {(r.searches || []).length === 0 && <span className="faint">S'ka kërkime të regjistruara.</span>}
                    {(r.searches || []).map((s: any) => (
                      <div key={s.id} style={{ padding: '4px 0', fontSize: 13 }}>
                        <div className="row-between wrap"><span>“{s.query}”</span><span className="faint">{s.resultsCount ?? 0} rezultate · {((s.durationMs || 0) / 1000).toFixed(1)}s · {s.status === 'error' ? <span className="text-bad">gabim</span> : <span className="text-ok">në rregull</span>}</span></div>
                        {s.human && <div className="text-bad" style={{ fontSize: 12.5 }}>{s.human.title} {s.human.action}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </Panel>
    </div>
  )
}
