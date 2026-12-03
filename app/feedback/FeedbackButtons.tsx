'use client'

import { useState } from 'react'
import type { Dict } from '@/lib/i18n'

// POST (jo GET): skanerët e email-it nuk mund të regjistrojnë feedback aksidentalisht.
export default function FeedbackButtons({ token, T }: { token: string; T: Dict['ui']['feedback'] }) {
  const OPTIONS = [
    { outcome: 'converted', emoji: '🎉', label: T.converted, desc: T.convertedD },
    { outcome: 'relevant', emoji: '👍', label: T.relevant, desc: T.relevantD },
    { outcome: 'no_response', emoji: '🤷', label: T.noResponse, desc: T.noResponseD },
    { outcome: 'not_relevant', emoji: '👎', label: T.notRelevant, desc: T.notRelevantD },
  ]
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [chosen, setChosen] = useState<string | null>(null)

  async function send(outcome: string) {
    setState('loading'); setChosen(outcome)
    try {
      const res = await fetch('/api/leads/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, outcome }) })
      setState(res.ok ? 'done' : 'error')
    } catch { setState('error') }
  }

  if (state === 'done') return <div className="alert alert-ok">{T.thanks.replace('{label}', OPTIONS.find((o) => o.outcome === chosen)?.label || '')}</div>
  return (
    <div className="stack">
      {OPTIONS.map((o) => (
        <button key={o.outcome} className="btn" style={{ justifyContent: 'flex-start', padding: '12px 14px', textAlign: 'left' }} onClick={() => send(o.outcome)} disabled={state === 'loading'}>
          <span style={{ fontSize: 18 }}>{o.emoji}</span>
          <span><strong>{o.label}</strong><br /><span className="faint" style={{ fontWeight: 400 }}>{o.desc}</span></span>
        </button>
      ))}
      {state === 'error' && <p className="text-bad" style={{ fontSize: 13 }}>{T.error}</p>}
    </div>
  )
}
