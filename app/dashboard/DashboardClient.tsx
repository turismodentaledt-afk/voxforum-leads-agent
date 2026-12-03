'use client'

import { useCallback, useEffect, useState } from 'react'
import { api } from './ui'
import Overview from './tabs/Overview'
import Customers from './tabs/Customers'
import Runs from './tabs/Runs'
import Billing from './tabs/Billing'
import Sponsors from './tabs/Sponsors'
import System from './tabs/System'

type Tab = 'overview' | 'customers' | 'runs' | 'billing' | 'sponsors' | 'system'
const POLL_MS = 45_000 // i rrallë me qëllim: kursen thirrjet e funksioneve në planin Hobby; pauzohet kur skeda s'është e dukshme

export default function DashboardClient({ initial }: { initial: any }) {
  const [data, setData] = useState<any>(initial)
  const [tab, setTab] = useState<Tab>('overview')
  const [toast, setToast] = useState<string | null>(null)
  const [busyRun, setBusyRun] = useState(false)

  const notify = useCallback((msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3200) }, [])
  const refresh = useCallback(async () => {
    const r = await api('/api/dashboard/snapshot')
    if (r.ok) setData(r.data)
  }, [])

  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') refresh() }
    const id = setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [refresh])

  async function runNow() {
    setBusyRun(true)
    const r = await api('/api/dashboard/run-agent', 'POST')
    notify(r.ok ? r.data.message : r.data.error || 'Agjenti nuk u nis.')
    setTimeout(() => { setBusyRun(false); refresh() }, 2500)
  }

  const s = data.settings
  const emergency = s.stopAllAgents || s.stopAllSearch || s.stopAllEmails
  const runningCount = data.runs.filter((r: any) => r.status === 'RUNNING').length
  const awaiting = data.customers.filter((c: any) => c.status === 'pending_payment').length
  const blocking = data.configIssues.filter((i: any) => i.level === 'error').length

  const nav: { id: Tab; label: string; icon: string; badge?: number | null; tone?: string }[] = [
    { id: 'overview', label: 'Përmbledhje', icon: '◎' },
    { id: 'customers', label: 'Klientët', icon: '👥', badge: data.customers.length },
    { id: 'runs', label: 'Ekzekutimet', icon: '⚡', badge: runningCount || null },
    { id: 'billing', label: 'Faturimi', icon: '💶', badge: awaiting || null },
    { id: 'sponsors', label: 'Sponsorët', icon: '💼', badge: data.sponsors.length },
    { id: 'system', label: 'Sistemi', icon: '⚙️', badge: blocking || null },
  ]
  const title = nav.find((n) => n.id === tab)!.label

  const navButtons = nav.map((n) => (
    <button key={n.id} className={`nav-item ${tab === n.id ? 'active' : ''}`} onClick={() => setTab(n.id)}>
      <span>{n.icon}</span>{n.label}{n.badge ? <span className="nav-count">{n.badge}</span> : null}
    </button>
  ))

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">L</div>Admin</div>
        {navButtons}
        <div className="sidebar-foot">
          <form action="/api/logout" method="POST"><button className="btn btn-sm btn-ghost" style={{ width: '100%' }} type="submit">Dil</button></form>
        </div>
      </aside>
      <div className="mobile-nav">{navButtons}</div>

      <main className="main">
        <div className="topbar">
          <div><h1 className="h1" style={{ marginBottom: 2 }}>{title}</h1></div>
          <div className="row wrap">
            <button className={`badge ${s.testMode ? 'badge-warn' : 'badge-ok'}`} style={{ border: 'none', cursor: 'pointer' }} onClick={() => setTab('system')} title="Ndrysho te Sistemi">
              {s.testMode ? '🧪 Modaliteti TEST' : '🟢 LIVE'}
            </button>
            <button className="btn btn-sm" onClick={refresh}>↻ Rifresko</button>
          </div>
        </div>

        {emergency && (
          <div className="banner-emergency">
            🚨 Emergjencë e ndezur:
            {s.stopAllAgents && <span>agjentët e ndalur</span>}
            {s.stopAllSearch && <span>kërkimi i ndalur</span>}
            {s.stopAllEmails && <span>email-et e ndalur</span>}
            <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setTab('system')}>Menaxho</button>
          </div>
        )}

        {tab === 'overview' && <Overview data={data} go={(t) => setTab(t as Tab)} runNow={runNow} busyRun={busyRun} />}
        {tab === 'customers' && <Customers data={data} refresh={refresh} notify={notify} />}
        {tab === 'runs' && <Runs data={data} refresh={refresh} notify={notify} runNow={runNow} busyRun={busyRun} />}
        {tab === 'billing' && <Billing data={data} refresh={refresh} notify={notify} />}
        {tab === 'sponsors' && <Sponsors data={data} refresh={refresh} notify={notify} />}
        {tab === 'system' && <System data={data} refresh={refresh} notify={notify} />}
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
