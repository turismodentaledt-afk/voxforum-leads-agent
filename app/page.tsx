import { resolvePrice } from '@/lib/pricing'
import { BRAND } from '@/lib/brand'
import SignupForm from '@/components/SignupForm'
import { COUNTRIES } from '@/lib/geo'

export const dynamic = 'force-dynamic'

const COPY = {
  sq: {
    h1: 'Klientë të interesuar, çdo ditë, pa i kërkuar vetë.',
    sub: 'Agjenti kërkon kompani që kanë realisht nevojë për shërbimin tënd, i vlerëson me AI dhe të dërgon deri në 3 në ditë me kontakt dhe arsyen pse përshtaten.',
    steps: [
      ['1', 'Përshkruaj biznesin', 'Thuaj çfarë ofron dhe kush është klienti yt ideal.'],
      ['2', 'Agjenti kërkon dhe filtron', 'Refuzon konkurrentët dhe kompanitë pa interes, bazuar në faqen e tyre.'],
      ['3', 'Merr kontaktet në email', 'Me score, arsye konkrete dhe opsion që t’i shkruajmë ne për ty.'],
    ],
    per: 'në vit', save: 'kurseni', ends: 'Promocioni mbaron',
    formTitle: 'Fillo tani', other: 'English',
    foot: 'Pagesë një herë në vit. Pa abonim automatik.',
  },
  en: {
    h1: 'Interested customers, every day, without searching yourself.',
    sub: 'The agent finds companies that genuinely need your service, qualifies them with AI and sends you up to 3 a day with contact details and why they fit.',
    steps: [
      ['1', 'Describe your business', 'Tell us what you offer and who your ideal customer is.'],
      ['2', 'The agent searches and filters', 'It rejects competitors and uninterested companies based on their own website.'],
      ['3', 'Get contacts by email', 'With a match score, a concrete reason, and an option for us to write to them for you.'],
    ],
    per: 'per year', save: 'save', ends: 'Promotion ends',
    formTitle: 'Get started', other: 'Shqip',
    foot: 'One payment per year. No automatic subscription.',
  },
}

export default async function Landing({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang: l } = await searchParams
  const lang: 'sq' | 'en' = l === 'en' ? 'en' : 'sq'
  const c = COPY[lang]
  const q = await resolvePrice()
  const onPromo = q.kind !== 'standard'

  return (
    <main className="page" style={{ maxWidth: 980, paddingTop: 24 }}>
      <div className="row-between" style={{ marginBottom: 36 }}>
        <div className="brand" style={{ padding: 0 }}><div className="brand-mark">L</div>{BRAND}</div>
        <div className="row">
          <a className="btn btn-sm btn-ghost" href={`/?lang=${lang === 'sq' ? 'en' : 'sq'}`}>🌐 {c.other}</a>
          <a className="btn btn-sm" href="/login">{lang === 'sq' ? 'Hyr' : 'Log in'}</a>
        </div>
      </div>

      <div className="landing-grid">
        <section className="stack-lg">
          <div className="stack">
            <h1 style={{ fontSize: 36, lineHeight: 1.12, letterSpacing: '-0.025em', fontWeight: 750 }}>{c.h1}</h1>
            <p className="muted" style={{ fontSize: 16 }}>{c.sub}</p>
          </div>

          <div className="card" style={{ background: 'var(--brand-soft)', borderColor: 'transparent' }}>
            <div className="row" style={{ alignItems: 'baseline' }}>
              <span style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-0.03em' }}>€{q.priceEur}</span>
              <span className="muted">{c.per}</span>
              {onPromo && <span className="faint" style={{ textDecoration: 'line-through', fontSize: 18 }}>€{q.standardPriceEur}</span>}
            </div>
            {onPromo && (
              <div className="row wrap" style={{ marginTop: 6 }}>
                <span className="badge badge-brand">{q.label}</span>
                <span className="badge badge-ok">{c.save} €{q.standardPriceEur - q.priceEur}</span>
                {q.promoEndsAt && <span className="faint" style={{ fontSize: 12 }}>{c.ends} {q.promoEndsAt.toISOString().slice(0, 10)}</span>}
              </div>
            )}
            <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>{c.foot}</div>
          </div>

          <div className="stack">
            {c.steps.map(([n, title, text]) => (
              <div key={n} className="row" style={{ alignItems: 'flex-start' }}>
                <div className="avatar" style={{ borderRadius: 10 }}>{n}</div>
                <div><strong>{title}</strong><div className="muted">{text}</div></div>
              </div>
            ))}
          </div>
        </section>

        <section className="card" id="start">
          <h2 className="h2" style={{ marginBottom: 14, fontSize: 18 }}>{c.formTitle}</h2>
          <SignupForm lang={lang} countries={COUNTRIES.map((c) => ({ code: c.code, name: c.name }))} />
        </section>
      </div>
    </main>
  )
}
