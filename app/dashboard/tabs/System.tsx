'use client'

import { useState } from 'react'
import { Badge, Panel, Empty, api, dt, type Notify } from '../ui'

interface Props { data: any; refresh: () => void; notify: Notify }

export default function System({ data, refresh, notify }: Props) {
  const s = data.settings
  const [email, setEmail] = useState(s.testModeEmail || '')

  async function setMode(testMode: boolean) {
    if (!testMode && !confirm('Kalon në LIVE: email-et do t’u shkojnë klientëve dhe kompanive të vërteta. Je i sigurt që gjithçka është testuar?')) return
    const r = await api('/api/dashboard/toggle-mode', 'POST', { testMode, testModeEmail: email })
    notify(r.ok ? (testMode ? 'Modaliteti TEST u ndez.' : 'Tani je në LIVE.') : r.data.error || 'Ndryshimi dështoi.'); refresh()
  }
  async function flag(field: string, value: boolean, label: string) {
    if (value && !confirm(`${label}: je i sigurt? Efekti është i menjëhershëm.`)) return
    const r = await api('/api/dashboard/emergency', 'POST', { field, value })
    notify(r.ok ? `${label}: ${value ? 'NDEZUR' : 'fikur'}` : r.data.error || 'Ndryshimi dështoi.'); refresh()
  }

  const switches = [
    { f: 'stopAllAgents', title: 'Ndalo të gjithë agjentët', text: 'Asnjë kërkim, asnjë email nga cron-et, asnjë kujtesë. Përdore kur diçka shkon keq në shkallë të gjerë.' },
    { f: 'stopAllSearch', title: 'Ndalo kërkimin e kompanive', text: 'Nuk përdoret SerpApi/AI. Kujtesat e rinovimit dhe pagesat vazhdojnë normalisht. Klientët mbeten për kur ta fikësh.' },
    { f: 'stopAllEmails', title: 'Ndalo email-et automatike', text: 'Asnjë email i automatizuar nuk del (kontakte, kujtesa, kompani, përgjigje). Email-et e sigurisë (reset fjalëkalimi, verifikim) lejohen. Kontaktet ruhen në dashboard.' },
  ]

  return (
    <div className="stack-lg" style={{ maxWidth: 820 }}>
      <Panel title="Modaliteti: TEST ose LIVE" action={<Badge tone={s.testMode ? 'warn' : 'ok'}>{s.testMode ? '🧪 TEST' : '🟢 LIVE'}</Badge>}>
        <div className="stack">
          <p className="muted" style={{ fontSize: 13 }}>
            <strong>TEST:</strong> asnjë email i automatizuar nuk shkon te klientët apo kompanitë — të gjitha ridrejtohen te adresa jote e testit (me paralajmërim në krye). Agjenti punon normalisht, kështu që mund ta provosh gjithçka pa rrezik.<br />
            <strong>LIVE:</strong> email-et shkojnë te marrësit e vërtetë.
          </p>
          <label className="label">Email-i ku i merr mesazhet e testit<input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ti@kompania.com" /></label>
          <div className="row">
            {s.testMode
              ? <><button className="btn btn-primary" onClick={() => setMode(true)}>Ruaj email-in e testit</button><button className="btn" onClick={() => setMode(false)}>Kalo në LIVE</button></>
              : <button className="btn" onClick={() => setMode(true)}>Kthehu në TEST</button>}
          </div>
        </div>
      </Panel>

      <Panel title="🚨 Butonat e emergjencës">
        {switches.map((x) => (
          <div key={x.f} className="switch-row">
            <div><div style={{ fontWeight: 650 }}>{x.title} {s[x.f] && <Badge tone="bad">NDEZUR</Badge>}</div><div className="faint" style={{ fontSize: 12.5, marginTop: 2 }}>{x.text}</div></div>
            <button className={`switch ${s[x.f] ? 'on' : ''}`} aria-label={x.title} onClick={() => flag(x.f, !s[x.f], x.title)} />
          </div>
        ))}
      </Panel>

      <Panel title="Lista e konfigurimit">
        {data.configIssues.length === 0 ? <Badge tone="ok">Gjithçka është konfiguruar ✓</Badge> : (
          <div className="stack">{data.configIssues.map((i: any, k: number) => <div key={k} className={i.level === 'error' ? 'text-bad' : ''} style={{ fontSize: 13 }}>{i.level === 'error' ? '● Kritike: ' : '○ Paralajmërim: '}{i.text}</div>)}</div>
        )}
      </Panel>

      <Panel title="Historiku i veprimeve të adminit" flush>
        {data.auditLog.length === 0 ? <Empty>Asnjë veprim.</Empty> : data.auditLog.map((a: any) => (
          <div key={a.id} className="lead-row" style={{ padding: '10px 18px' }}><div className="row-between wrap"><span><strong>{a.action}</strong> — {a.detail}</span><span className="faint" style={{ fontSize: 12 }}>{dt(a.createdAt)}</span></div></div>
        ))}
      </Panel>

      <Panel title="Kopje rezervë">
        <div className="row wrap"><a className="btn" href="/api/dashboard/backup">💾 Shkarko JSON (pa fjalëkalime)</a></div>
      </Panel>
    </div>
  )
}
