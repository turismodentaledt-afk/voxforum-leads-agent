'use client'

import { useState } from 'react'
import { priceForMonths } from '@/lib/invoice-calc'
import type { Dict } from '@/lib/i18n'

interface Quote { priceEur: number; standardPriceEur: number; label: string | null }
interface Bank { bankName: string; accountHolder: string; iban: string; swift: string; currency: string }
interface BankResult { amountText: string; reference: string; dueDate: string; accounts: Bank[] }

const f = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? `{${k}}`))

export default function RenewPanel({
  T, initial, initialCode, monthsOptions, cardEnabled, email, defaults,
}: {
  T: Dict['ui']['renew']; initial: Quote; initialCode: string; monthsOptions: number[]; cardEnabled: boolean; email: string
  defaults: { company: string; address: string; country: string; taxId: string }
}) {
  const [months, setMonths] = useState(monthsOptions.includes(12) ? 12 : monthsOptions[monthsOptions.length - 1])
  const [code, setCode] = useState(initialCode)
  const [quote, setQuote] = useState<Quote>(initial)
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [bill, setBill] = useState(defaults)
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState<'card' | 'bank' | null>(null)
  const [error, setError] = useState('')
  const [bank, setBank] = useState<(BankResult & { invoiceId: string; emailed: boolean }) | null>(null)

  const total = priceForMonths(quote.priceEur, months)
  const fullTotal = priceForMonths(quote.standardPriceEur, months)
  const periodLabel = (m: number) => (m === 12 ? T.year : m % 12 === 0 ? f(T.years, { n: m / 12 }) : f(T.months, { n: m }))

  async function applyCode() {
    const res = await fetch('/api/billing/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
    const r = await res.json()
    setQuote({ priceEur: r.priceEur, standardPriceEur: r.standardPriceEur, label: r.label })
    setCodeMsg(r.codeError ? { ok: false, text: r.codeError } : code.trim() ? { ok: true, text: T.codeApplied } : null)
  }

  async function pay(method: 'card' | 'bank') {
    setError('')
    if (!bill.address.trim() || !bill.country.trim()) { setError(T.errFields); return }
    if (!accepted) { setError(T.errAccept); return }
    setBusy(method)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ months, promoCode: code, method, acceptTerms: true, billing: bill }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || T.errGeneric); return }
      if (data.url) { window.location.href = data.url; return }
      if (data.bank) setBank({ ...data.bank, invoiceId: data.invoiceId, emailed: !!data.emailed })
    } catch { setError(T.errNet) }
    finally { setBusy(null) }
  }

  if (bank) {
    return (
      <div className="stack">
        <div className="alert alert-ok">{bank.emailed ? f(T.bankSent, { email }) : T.bankReady}</div>
        <div className="card" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
          <div className="row-between wrap">
            <div><div className="faint" style={{ fontSize: 12 }}>{T.amount}</div><strong style={{ fontSize: 22 }}>{bank.amountText}</strong></div>
            <div><div className="faint" style={{ fontSize: 12 }}>{T.reference}</div><strong className="mono" style={{ fontSize: 15 }}>{bank.reference}</strong></div>
            <div><div className="faint" style={{ fontSize: 12 }}>{T.due}</div><strong>{bank.dueDate}</strong></div>
          </div>
        </div>
        {bank.accounts.map((a, i) => (
          <div key={i} className="reason">
            <strong>{a.bankName || T.bankLabel}</strong>{a.accountHolder ? ` — ${a.accountHolder}` : ''}<br />
            IBAN: <strong className="mono">{a.iban}</strong>{a.swift ? <><br />SWIFT/BIC: {a.swift}</> : null}<br />{a.currency}
          </div>
        ))}
        <div className="row wrap">
          <a className="btn btn-sm" href={`/api/billing/documents/${bank.invoiceId}?kind=invoice`}>⬇ {T.dlInvoice}</a>
          <a className="btn btn-sm" href={`/api/billing/documents/${bank.invoiceId}?kind=contract`}>⬇ {T.dlAgreement}</a>
        </div>
        <p className="muted" style={{ fontSize: 13 }}>{T.bankNote}</p>
      </div>
    )
  }

  return (
    <div className="stack">
      {monthsOptions.length > 1 && (
        <div className="label">{T.period}
          <div className="row wrap">
            {monthsOptions.map((m) => (
              <button key={m} type="button" className={`btn ${months === m ? 'btn-primary' : ''}`} onClick={() => setMonths(m)}>
                {periodLabel(m)} · €{priceForMonths(quote.priceEur, m)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="row" style={{ alignItems: 'baseline' }}>
        <span style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.03em' }}>€{total}</span>
        <span className="muted">/ {periodLabel(months)}</span>
        {total < fullTotal && <span className="faint" style={{ textDecoration: 'line-through' }}>€{fullTotal}</span>}
        {quote.label && <span className="badge badge-brand">{quote.label}</span>}
      </div>

      <div className="label">{T.promo}
        <div className="row">
          <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder={T.optional} />
          <button className="btn" type="button" onClick={applyCode}>{T.apply}</button>
        </div>
        {codeMsg && <span className={codeMsg.ok ? 'text-ok' : 'text-bad'} style={{ fontSize: 12 }}>{codeMsg.text}</span>}
      </div>

      <div className="card stack" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
        <strong style={{ fontSize: 13 }}>{T.billingTitle}</strong>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <label className="label grow">{T.company}<input className="input" value={bill.company} onChange={(e) => setBill({ ...bill, company: e.target.value })} /></label>
          <label className="label grow">{T.taxId}<input className="input" value={bill.taxId} onChange={(e) => setBill({ ...bill, taxId: e.target.value })} /></label>
        </div>
        <label className="label">{T.address}<input className="input" value={bill.address} onChange={(e) => setBill({ ...bill, address: e.target.value })} placeholder={T.addressPh} /></label>
        <label className="label">{T.country}<input className="input" value={bill.country} onChange={(e) => setBill({ ...bill, country: e.target.value })} /></label>
      </div>

      <label className="row" style={{ fontSize: 13, alignItems: 'flex-start' }}>
        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} style={{ marginTop: 3 }} />
        <span>{f(T.accept, { period: periodLabel(months) })}</span>
      </label>

      <div className="stack">
        {cardEnabled && (
          <button className="btn btn-primary btn-block" onClick={() => pay('card')} disabled={!!busy}>
            {busy === 'card' ? T.redirecting : `💳 ${T.payCard} — €${total}`}
          </button>
        )}
        <button className={`btn btn-block ${cardEnabled ? '' : 'btn-primary'}`} onClick={() => pay('bank')} disabled={!!busy}>
          {busy === 'bank' ? T.preparing : `🏦 ${T.payBank} — €${total}`}
        </button>
      </div>
      {error && <div className="alert alert-bad">{error}</div>}
      <p className="faint" style={{ fontSize: 12 }}>{T.onePayment}</p>
    </div>
  )
}
