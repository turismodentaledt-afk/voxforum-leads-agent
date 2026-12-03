'use client'

import type { ReactNode } from 'react'

export type Notify = (msg: string) => void

export const dt = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleString('sq-AL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
export const dd = (d: string | Date | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : '—')
export const eur = (cents: number) => `€${(cents / 100).toFixed(2)}`
export const initials = (name: string) => (name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
export const daysUntil = (d: string | Date) => Math.ceil((new Date(d).getTime() - Date.now()) / 86_400_000)

export async function api(url: string, method = 'GET', body?: unknown): Promise<{ ok: boolean; data: any }> {
  try {
    const res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, data }
  } catch {
    return { ok: false, data: { error: 'Lidhja me serverin dështoi. Kontrollo internetin dhe provo sërish.' } }
  }
}

export function Score({ value }: { value: number | null | undefined }) {
  if (value == null) return <span className="faint">—</span>
  const cls = value >= 80 ? 'score-high' : value < 70 ? 'score-low' : ''
  return <span className={`score ${cls}`}><span className="score-bar"><span style={{ width: `${value}%` }} /></span>{value}%</span>
}

export function Badge({ tone = '', children }: { tone?: 'ok' | 'warn' | 'bad' | 'info' | 'brand' | ''; children: ReactNode }) {
  return <span className={`badge ${tone ? `badge-${tone}` : ''}`}>{children}</span>
}

export function Kpi({ value, label, sub }: { value: ReactNode; label: string; sub?: string }) {
  return <div className="stat"><div className="stat-value">{value}</div><div className="stat-label">{label}</div>{sub && <div className="stat-sub">{sub}</div>}</div>
}

export function Panel({ title, action, children, flush }: { title?: ReactNode; action?: ReactNode; children: ReactNode; flush?: boolean }) {
  return (
    <div className="panel">
      {(title || action) && <div className="panel-head"><div className="h2">{title}</div>{action}</div>}
      <div className={flush ? '' : 'panel-body'}>{children}</div>
    </div>
  )
}

// Gabim i shpjeguar: çfarë ndodhi, pse, çfarë të bësh — pa gjuhë kodi. Detajet teknike janë të mbyllura si parazgjedhje.
export function HumanError({ human, raw }: { human: { title: string; why: string; action: string; severity: string }; raw?: string | null }) {
  const tone = human.severity === 'critical' ? 'alert-bad' : human.severity === 'info' ? 'alert-ok' : 'alert-warn'
  return (
    <div className={`alert ${tone}`}>
      <div style={{ fontWeight: 650 }}>{human.title}</div>
      <div style={{ marginTop: 4 }}><strong>Pse:</strong> {human.why}</div>
      <div style={{ marginTop: 2 }}><strong>Çfarë të bësh:</strong> {human.action}</div>
      {raw && <details style={{ marginTop: 6, opacity: 0.8 }}><summary style={{ cursor: 'pointer', fontSize: 12 }}>Detaje teknike (për mbështetje)</summary><div className="mono" style={{ marginTop: 4, wordBreak: 'break-word' }}>{raw}</div></details>}
    </div>
  )
}

export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>
