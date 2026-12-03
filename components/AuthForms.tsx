'use client'

import { useState } from 'react'

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, data }
}

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const { ok, data } = await post('/api/account/login', { email, password, next })
      if (!ok) { setError(data.error || 'Could not log in.'); return }
      window.location.href = data.redirect || '/my-leads'
    } catch { setError('Network error — please try again.') } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="stack">
      <label className="label">Email<input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></label>
      <label className="label">
        <span className="row-between"><span>Password</span><a href="/forgot-password" style={{ fontWeight: 500 }}>Forgot password?</a></span>
        <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>
      <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</button>
      {error && <div className="alert alert-bad">{error}</div>}
    </form>
  )
}

export function ForgotForm() {
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true)
    await post('/api/account/forgot', { email }).catch(() => null)
    setDone(true); setBusy(false)
  }
  if (done) return <div className="alert alert-ok">If an account exists for that email, we sent a link to set a new password. It works for 1 hour.</div>
  return (
    <form onSubmit={submit} className="stack">
      <label className="label">Email<input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></label>
      <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
    </form>
  )
}

export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError('')
    if (password !== confirm) { setError('Passwords do not match.'); return }
    setBusy(true)
    try {
      const { ok, data } = await post('/api/account/reset', { token, password })
      if (!ok) { setError(data.error || 'Could not set the password.'); return }
      window.location.href = data.redirect || '/my-leads'
    } catch { setError('Network error — please try again.') } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="stack">
      <label className="label">New password
        <input className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={10} autoFocus />
        <span className="hint">At least 10 characters.</span>
      </label>
      <label className="label">Repeat password<input className="input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></label>
      <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save password & log in'}</button>
      {error && <div className="alert alert-bad">{error}</div>}
    </form>
  )
}

export function ChangePasswordForm({ T }: { T: { curPw: string; newPw: string; repeatPw: string; update: string; updated: string; mismatch: string } }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null)
    if (next !== confirm) { setMsg({ ok: false, text: T.mismatch }); return }
    setBusy(true)
    try {
      const { ok, data } = await post('/api/account/change-password', { currentPassword: current, newPassword: next })
      setMsg(ok ? { ok: true, text: T.updated } : { ok: false, text: data.error || '…' })
      if (ok) { setCurrent(''); setNext(''); setConfirm('') }
    } catch { setMsg({ ok: false, text: '…' }) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="stack">
      <label className="label">{T.curPw}<input className="input" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required /></label>
      <label className="label">{T.newPw}<input className="input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={10} /></label>
      <label className="label">{T.repeatPw}<input className="input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></label>
      <div><button className="btn btn-primary" type="submit" disabled={busy}>{T.update}</button></div>
      {msg && <div className={`alert ${msg.ok ? 'alert-ok' : 'alert-bad'}`}>{msg.text}</div>}
    </form>
  )
}

export function ResendVerifyButton({ label }: { label: string }) {
  const [state, setState] = useState<'idle' | 'sent' | 'error'>('idle')
  async function go() {
    const { ok } = await post('/api/account/resend-verification', {}).catch(() => ({ ok: false }))
    setState(ok ? 'sent' : 'error')
  }
  if (state === 'sent') return <span className="text-ok" style={{ fontSize: 13 }}>✓</span>
  return <button className="btn btn-sm" onClick={go}>{label}</button>
}
