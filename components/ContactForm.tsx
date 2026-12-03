'use client'

import { useState } from 'react'
import type { Dict } from '@/lib/i18n'

// Forma "Kontaktoje ti për mua". Me preview=true (klientët): hapi 1 gjeneron draftin, klienti e lexon/redakton, hapi 2 dërgon TEKSTIN E VET.
// Pa preview (sponsorët): dërgim i drejtpërdrejtë.
export default function ContactForm({ endpoint, token, preview, T }: { endpoint: string; token: string; preview: boolean; T: Dict['ui']['contact'] }) {
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [draft, setDraft] = useState('')
  const [step, setStep] = useState<'form' | 'review' | 'done'>('form')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [testMode, setTestMode] = useState(false)

  async function call(action: 'preview' | 'send') {
    setBusy(true); setError('')
    try {
      const res = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action, contactPhone: phone.trim(), senderDisplayName: name.trim(), ...(action === 'send' && preview ? { body: draft } : {}) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || '…'); return }
      if (action === 'preview') { setDraft(data.draft || ''); setStep('review') } else { setTestMode(!!data.testMode); setStep('done') }
    } catch { setError('…') } finally { setBusy(false) }
  }

  if (step === 'done') {
    return <div className="alert alert-ok">{T.done}{testMode && <div style={{ marginTop: 6 }}>(Test mode)</div>}</div>
  }
  const ready = name.trim() && phone.trim()

  if (step === 'review') {
    return (
      <div className="stack">
        <label className="label">{T.review}
          <textarea className="textarea" style={{ minHeight: 190 }} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <span className="hint">{T.sigHint}</span>
        </label>
        <div className="row">
          <button className="btn" onClick={() => setStep('form')} disabled={busy}>{T.back}</button>
          <button className="btn btn-primary grow" onClick={() => call('send')} disabled={busy || draft.trim().length < 20}>{busy ? T.sending : T.send}</button>
        </div>
        {error && <p className="text-bad" style={{ fontSize: 13 }}>{error}</p>}
      </div>
    )
  }

  return (
    <div className="stack">
      <p className="muted" style={{ fontSize: 13 }}>{T.sigNote}</p>
      <label className="label">{T.yourName}<input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={T.namePh} /></label>
      <label className="label">{T.yourPhone}<input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+355 69 123 4567" /></label>
      <button className="btn btn-primary btn-block" onClick={() => call(preview ? 'preview' : 'send')} disabled={busy || !ready}>
        {busy ? T.working : preview ? T.write : T.send}
      </button>
      {error && <p className="text-bad" style={{ fontSize: 13 }}>{error}</p>}
    </div>
  )
}
