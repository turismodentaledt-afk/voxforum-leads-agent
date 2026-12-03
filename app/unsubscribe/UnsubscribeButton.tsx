'use client'

import { useState } from 'react'

export default function UnsubscribeButton({ token, T }: { token: string; T: { btn: string; working: string; done: string; error: string } }) {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')

  async function go() {
    setState('loading')
    try {
      const res = await fetch(`/api/unsubscribe?t=${encodeURIComponent(token)}`, { method: 'POST' })
      setState(res.ok ? 'done' : 'error')
    } catch { setState('error') }
  }

  if (state === 'done') return <div className="alert alert-ok">{T.done}</div>
  return (
    <>
      <button className="btn btn-primary btn-block" onClick={go} disabled={state === 'loading'}>{state === 'loading' ? T.working : T.btn}</button>
      {state === 'error' && <p className="text-bad" style={{ marginTop: 10, fontSize: 13 }}>{T.error}</p>}
    </>
  )
}
