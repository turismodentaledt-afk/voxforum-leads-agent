'use client'

import { useState } from 'react'
import type { Dict } from '@/lib/i18n'

export default function StudentStopControls({
  alreadyStopped, stopReason, contributionUrl, T,
}: { alreadyStopped: boolean; stopReason: string | null; contributionUrl: string | null; T: Dict['ui']['leads'] }) {
  const [state, setState] = useState<'idle' | 'loading' | 'stopped'>(alreadyStopped ? 'stopped' : 'idle')
  const [finalReason, setFinalReason] = useState<string | null>(stopReason)

  async function stop(reason: 'found_it' | 'manual_stop') {
    setState('loading')
    try {
      await fetch('/api/leads/student-stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) })
    } catch { /* cron-i e kontrollon jobSearchStoppedAt vetë */ }
    setFinalReason(reason); setState('stopped')
  }

  if (state === 'stopped') {
    return (
      <div className="card" style={{ marginTop: 20 }}>
        <p style={{ fontWeight: 600, marginBottom: 6 }}>{finalReason === 'found_it' ? T.stopThanks : T.stopDone}</p>
        {contributionUrl && <a className="btn btn-primary" href={contributionUrl}>→</a>}
      </div>
    )
  }
  return (
    <div className="row wrap" style={{ marginTop: 20 }}>
      <button className="btn grow" onClick={() => stop('found_it')} disabled={state === 'loading'}>{T.stopFound}</button>
      <button className="btn grow" onClick={() => stop('manual_stop')} disabled={state === 'loading'}>{T.stopMore}</button>
    </div>
  )
}
