import { BRAND } from '@/lib/brand'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams
  return (
    <main className="center-page">
      <div className="card card-narrow">
        <div className="brand" style={{ paddingLeft: 0 }}>
          <div className="brand-mark">V</div>
          <span>{BRAND}</span>
        </div>
        <p className="muted" style={{ marginBottom: 18 }}>Hyr për të menaxhuar agjentët, pjesëmarrësit dhe sponsorët.</p>
        <form action="/api/login" method="POST" className="stack">
          <label className="label">
            Fjalëkalimi
            <input className="input" type="password" name="password" placeholder="••••••••" autoFocus required />
          </label>
          <button className="btn btn-primary btn-block" type="submit">Hyr</button>
        </form>
        {params?.error === 'ratelimit' && (
          <div className="alert alert-warn" style={{ marginTop: 14 }}>Shumë përpjekje — provo përsëri pas 15 minutash.</div>
        )}
        {params?.error === '1' && (
          <div className="alert alert-bad" style={{ marginTop: 14 }}>Fjalëkalim i gabuar.</div>
        )}
      </div>
    </main>
  )
}
