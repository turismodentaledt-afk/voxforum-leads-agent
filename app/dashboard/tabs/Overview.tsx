'use client'

import { Kpi, Panel, Badge, Empty, dt, daysUntil, type Notify } from '../ui'

interface Props { data: any; go: (t: string) => void; runNow: () => void; busyRun: boolean }

export default function Overview({ data, go, runNow, busyRun }: Props) {
  const { customers, payments, runs, invoices, configIssues, settings, pendingToday, notifications } = data
  const biz = customers.filter((c: any) => c.participantType !== 'student')
  const active = biz.filter((c: any) => c.status === 'active')
  const awaiting = biz.filter((c: any) => c.status === 'pending_payment')
  const expiring = active.filter((c: any) => { const d = daysUntil(c.trialEndsAt); return d >= 0 && d <= 7 && new Date(c.trialEndsAt).getFullYear() < 2090 })
  const overdue = invoices.filter((i: any) => i.status === 'issued' && new Date(i.dueAt) < new Date())
  const dayAgo = Date.now() - 86_400_000
  const failed = runs.filter((r: any) => r.status === 'FAILED' && new Date(r.startedAt).getTime() > dayAgo && r.human)
  const blocking = configIssues.filter((i: any) => i.level === 'error')

  const revenue = payments.reduce((a: number, p: any) => a + p.amountEur, 0)
  const totalLeads = customers.reduce((a: number, c: any) => a + c.stats.totalLeads, 0)
  const scored = customers.filter((c: any) => c.stats.avgScore != null && c.stats.totalLeads > 0)
  const avgScore = scored.length ? Math.round(scored.reduce((a: number, c: any) => a + c.stats.avgScore * c.stats.totalLeads, 0) / scored.reduce((a: number, c: any) => a + c.stats.totalLeads, 0)) : null
  const positive = customers.reduce((a: number, c: any) => a + c.stats.positive, 0)
  const converted = customers.reduce((a: number, c: any) => a + c.stats.converted, 0)

  type Item = { tone: 'critical' | 'warning'; title: string; text: string; action?: { label: string; run: () => void } }
  const items: Item[] = []
  if (settings.stopAllAgents || settings.stopAllSearch || settings.stopAllEmails)
    items.push({ tone: 'critical', title: 'Një buton emergjence është i ndezur', text: 'Pjesë të sistemit janë të ndalura me qëllim. Fike kur të jesh gati.', action: { label: 'Hap "Sistemi"', run: () => go('system') } })
  if (blocking.length) items.push({ tone: 'critical', title: `${blocking.length} gjëra mungojnë në konfigurim`, text: blocking.slice(0, 2).map((b: any) => b.text).join(' · '), action: { label: 'Shiko listën', run: () => go('system') } })
  for (const r of failed.slice(0, 3)) items.push({ tone: r.human.severity === 'critical' ? 'critical' : 'warning', title: `${r.participant?.name || r.sponsor?.companyName || 'Agjenti'}: ${r.human.title}`, text: r.human.action, action: { label: 'Detajet', run: () => go('runs') } })
  if (pendingToday > 0 && !settings.stopAllAgents) items.push({ tone: 'warning', title: `${pendingToday} klientë ende pa u përpunuar sot`, text: 'Cron-i ditor i përpunon vetë; mund ta nxitësh tani.', action: { label: busyRun ? 'Po nis…' : 'Ekzekuto tani', run: runNow } })
  if (awaiting.length) items.push({ tone: 'warning', title: `${awaiting.length} klientë presin të paguajnë`, text: 'Kur ta shohësh pagesën në llogari, shëno faturën si të paguar.', action: { label: 'Hap faturimin', run: () => go('billing') } })
  if (overdue.length) items.push({ tone: 'warning', title: `${overdue.length} fatura kanë kaluar afatin`, text: 'Mund të duhet një kujtesë ose anulim i faturës.', action: { label: 'Shiko faturat', run: () => go('billing') } })
  if (expiring.length) items.push({ tone: 'warning', title: `${expiring.length} klientë i skadon qasja brenda 7 ditësh`, text: expiring.slice(0, 3).map((c: any) => c.name).join(', '), action: { label: 'Shiko klientët', run: () => go('customers') } })

  return (
    <div className="stack-lg">
      <div className="stats" style={{ marginBottom: 0 }}>
        <Kpi value={`€${revenue}`} label="Të ardhura gjithsej" sub={`${payments.length} pagesa`} />
        <Kpi value={active.length} label="Klientë aktivë" sub={`${awaiting.length} në pritje të pagesës`} />
        <Kpi value={totalLeads} label="Kontakte të dërguara" sub={avgScore != null ? `score mesatar ${avgScore}%` : undefined} />
        <Kpi value={positive} label="Përgjigje pozitive" />
        <Kpi value={converted} label="Konvertime" />
      </div>

      <Panel title="Kërkon vëmendjen tënde" action={items.length === 0 ? <Badge tone="ok">Gjithçka në rregull</Badge> : <Badge tone="warn">{items.length}</Badge>}>
        {items.length === 0 ? <Empty>Asgjë nuk kërkon veprim tani. 🎉</Empty> : (
          <div className="stack">
            {items.map((it, i) => (
              <div key={i} className={`attn attn-${it.tone}`}>
                <div className="grow"><div className="attn-title">{it.title}</div><div className="attn-text">{it.text}</div></div>
                {it.action && <button className="btn btn-sm" onClick={it.action.run}>{it.action.label}</button>}
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Aktiviteti i fundit" flush>
        {notifications.length === 0 ? <Empty>Ende s'ka aktivitet.</Empty> : (
          <div>
            {notifications.slice(0, 12).map((n: any) => (
              <div key={n.id} className="lead-row" style={{ padding: '12px 18px' }}>
                <div className="row-between wrap">
                  <span>{n.message}</span>
                  <span className="faint" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{dt(n.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}
