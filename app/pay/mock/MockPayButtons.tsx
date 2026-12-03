'use client'

import { useState } from 'react'

export default function MockPayButtons({ token }: { token: string }) {
  const [busy, setBusy] = useState(false)
  async function go(outcome: 'paid' | 'failed') {
    setBusy(true)
    const res = await fetch('/api/pay/mock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: token, outcome }) })
    const data = await res.json().catch(() => ({}))
    window.location.href = data.redirect || '/renew'
  }
  return (
    <div className="row">
      <button className="btn btn-primary grow" disabled={busy} onClick={() => go('paid')}>✓ Simulate successful payment</button>
      <button className="btn grow" disabled={busy} onClick={() => go('failed')}>✕ Cancel</button>
    </div>
  )
}
