'use client'

import { useState } from 'react'

const T = {
  sq: {
    name: 'Emri yt', email: 'Email', password: 'Fjalëkalimi', password2: 'Përsërit fjalëkalimin', pwHint: 'Të paktën 10 karaktere.', pwMismatch: 'Fjalëkalimet nuk përputhen.', haveAccount: 'Ke tashmë llogari?', login: 'Hyr', phone: 'Telefon (opsional)',
    desc: 'Çfarë ofron biznesi yt?', descHint: 'Shkruaj 2–4 fjali: shërbimi/produkti, për kë punon, çfarë të bën ndryshe.',
    ideal: 'Klienti yt ideal (opsional)', idealHint: 'p.sh. Restorante të vogla me faqe interneti, pa kontabilist të brendshëm.',
    country: 'Vendi', city: 'Qyteti', industries: 'Industritë e synuara (opsional)', industriesHint: 'Të ndara me presje. Nëse e lë bosh, i zgjedh agjenti nga përshkrimi.',
    code: 'Kod promocional (opsional)', apply: 'Apliko',
    terms: 'Pranoj', termsLink: 'kushtet dhe politikën e privatësisë', termsAfter: ' dhe lejoj dërgimin e email-eve prezantuese në emrin tim, vetëm me miratimin tim.',
    submit: 'Vazhdo te pagesa', working: 'Duke analizuar biznesin tënd…',
  },
  en: {
    name: 'Your name', email: 'Email', password: 'Password', password2: 'Repeat password', pwHint: 'At least 10 characters.', pwMismatch: 'Passwords do not match.', haveAccount: 'Already have an account?', login: 'Log in', phone: 'Phone (optional)',
    desc: 'What does your business offer?', descHint: 'Write 2–4 sentences: your service/product, who you work for, what makes you different.',
    ideal: 'Your ideal customer (optional)', idealHint: 'e.g. Small restaurants with a website and no in-house accountant.',
    country: 'Country', city: 'City', industries: 'Target industries (optional)', industriesHint: 'Comma-separated. If left empty, the agent picks them from your description.',
    code: 'Promo code (optional)', apply: 'Apply',
    terms: 'I accept the', termsLink: 'terms and privacy policy', termsAfter: ' and allow introduction emails to be sent on my behalf, only with my approval.',
    submit: 'Continue to payment', working: 'Analysing your business…',
  },
}

export default function SignupForm({ lang, countries }: { lang: 'sq' | 'en'; countries: { code: string; name: string }[] }) {
  const t = T[lang]
  const [v, setV] = useState({
    name: '', email: '', password: '', password2: '', phone: '', description: '', idealCustomer: '', countryCode: '', city: '',
    industries: '', promoCode: '', accepted: false, hp: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((p) => ({ ...p, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }))

  async function checkCode() {
    if (!v.promoCode.trim()) return
    const res = await fetch('/api/billing/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: v.promoCode }) })
    const q = await res.json()
    setCodeMsg(q.codeError ? { ok: false, text: q.codeError } : { ok: true, text: `€${q.priceEur} / year — ${q.label || ''}` })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (v.password !== v.password2) { setError(t.pwMismatch); return }
    setBusy(true); setError(''); setInfo('')
    try {
      const res = await fetch('/api/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'Something went wrong.'); return }
      window.location.href = data.redirect
    } catch {
      setError('Network error — please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label className="label grow">{t.name}<input className="input" value={v.name} onChange={set('name')} required minLength={2} /></label>
        <label className="label grow">{t.email}<input className="input" type="email" value={v.email} onChange={set('email')} required /></label>
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label className="label grow">{t.password}
          <input className="input" type="password" autoComplete="new-password" value={v.password} onChange={set('password')} required minLength={10} />
          <span className="hint">{t.pwHint}</span>
        </label>
        <label className="label grow">{t.password2}
          <input className="input" type="password" autoComplete="new-password" value={v.password2} onChange={set('password2')} required />
        </label>
      </div>
      <label className="label">{t.phone}<input className="input" type="tel" value={v.phone} onChange={set('phone')} /></label>
      <label className="label">{t.desc}
        <textarea className="textarea" value={v.description} onChange={set('description')} required minLength={40} />
        <span className="hint">{t.descHint}</span>
      </label>
      <label className="label">{t.ideal}
        <textarea className="textarea" style={{ minHeight: 64 }} value={v.idealCustomer} onChange={set('idealCustomer')} />
        <span className="hint">{t.idealHint}</span>
      </label>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label className="label grow">{t.country}
          <select className="select" value={v.countryCode} onChange={(e) => setV((p) => ({ ...p, countryCode: e.target.value }))} required>
            <option value="" disabled>—</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
        <label className="label grow">{t.city}<input className="input" value={v.city} onChange={set('city')} /></label>
      </div>
      <label className="label">{t.industries}
        <input className="input" value={v.industries} onChange={set('industries')} />
        <span className="hint">{t.industriesHint}</span>
      </label>

      <div className="label">{t.code}
        <div className="row">
          <input className="input" value={v.promoCode} onChange={set('promoCode')} onBlur={checkCode} />
          <button type="button" className="btn" onClick={checkCode}>{t.apply}</button>
        </div>
        {codeMsg && <span className={codeMsg.ok ? 'text-ok' : 'text-bad'} style={{ fontSize: 12 }}>{codeMsg.text}</span>}
      </div>

      {/* honeypot — i padukshëm për njerëzit */}
      <input tabIndex={-1} autoComplete="off" value={v.hp} onChange={set('hp')} style={{ position: 'absolute', left: '-9999px' }} aria-hidden />

      <label className="row" style={{ fontSize: 13, alignItems: 'flex-start' }}>
        <input type="checkbox" checked={v.accepted} onChange={set('accepted')} required style={{ marginTop: 3 }} />
        <span>{t.terms} <a href="/terms" target="_blank">{t.termsLink}</a>{t.termsAfter}</span>
      </label>

      <button className="btn btn-primary btn-block" type="submit" disabled={busy || !v.accepted}>{busy ? t.working : t.submit}</button>
      {error && <div className="alert alert-bad">{error}</div>}
      <p className="muted" style={{ fontSize: 13, textAlign: 'center' }}>{t.haveAccount} <a href="/login">{t.login}</a></p>
      {info && <div className="alert alert-ok">{info}</div>}
    </form>
  )
}
