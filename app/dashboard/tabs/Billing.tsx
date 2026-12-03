'use client'

import { useState } from 'react'
import { Badge, Panel, Empty, Kpi, api, dt, dd, eur, type Notify } from '../ui'

type Sub = 'invoices' | 'pricing' | 'company' | 'payments'

export default function Billing({ data, refresh, notify }: { data: any; refresh: () => void; notify: Notify }) {
  const [sub, setSub] = useState<Sub>('invoices')
  const [pricing, setPricing] = useState(data.pricing)
  const [codes, setCodes] = useState<any[]>(data.promoCodes)
  const [pf, setPf] = useState({
    standardPriceEur: String(data.pricing.standardPriceEur), promoPriceEur: data.pricing.promoPriceEur != null ? String(data.pricing.promoPriceEur) : '',
    promoActive: !!data.pricing.promoActive, promoLabel: data.pricing.promoLabel || '', promoEndsAt: data.pricing.promoEndsAt ? String(data.pricing.promoEndsAt).slice(0, 10) : '',
  })
  const b = data.billing
  const [bs, setBs] = useState({
    companyName: b.companyName || '', legalAddress: b.legalAddress || '', taxId: b.taxId || '', email: b.email || '', phone: b.phone || '', website: b.website || '',
    vatRate: String(b.vatRate ?? 0), pricesIncludeVat: b.pricesIncludeVat !== false, invoicePrefix: b.invoicePrefix || 'INV', invoiceTitle: b.invoiceTitle || 'Proforma Invoice',
    invoiceNotes: b.invoiceNotes || '', allowedMonths: b.allowedMonths || '12', dueDays: String(b.dueDays ?? 7), contractTemplate: b.contractTemplate || '',
    governingLaw: b.governingLaw || '', contractCity: b.contractCity || '', bankAccounts: (Array.isArray(b.bankAccounts) ? b.bankAccounts : []) as any[],
  })

  const awaiting = data.invoices.filter((i: any) => i.status === 'issued').length
  const revenue = data.payments.reduce((a: number, p: any) => a + p.amountEur, 0)
  const live = pf.promoActive && pf.promoPriceEur ? Math.min(Number(pf.promoPriceEur), Number(pf.standardPriceEur)) : Number(pf.standardPriceEur)

  async function markPaid(inv: any) {
    if (!confirm(`Konfirmo që ke marrë ${eur(inv.grossCents)} për faturën ${inv.number}. Aktivizon ${inv.months} muaj dhe i dërgon klientit kuponin dhe kontratën.`)) return
    const r = await api('/api/dashboard/activate-subscription', 'POST', { participantId: inv.participantId, invoiceId: inv.id })
    notify(r.ok ? 'Paguar — qasja u aktivizua.' : r.data.error || 'Nuk u aktivizua.'); if (r.ok) refresh()
  }
  async function voidInv(inv: any) {
    if (!confirm(`Anulo faturën ${inv.number}?`)) return
    const r = await api(`/api/dashboard/invoices/${inv.id}`, 'POST', { action: 'void' })
    notify(r.ok ? 'Fatura u anulua.' : r.data.error || 'Nuk u anulua.'); if (r.ok) refresh()
  }
  async function savePricing() {
    const r = await api('/api/dashboard/pricing', 'PUT', pf)
    if (r.ok) setPricing(r.data.pricing); notify(r.ok ? 'Çmimet u ruajtën.' : r.data.error || 'Nuk u ruajtën.')
  }
  async function saveBilling() {
    const r = await api('/api/dashboard/billing-settings', 'PUT', bs)
    notify(r.ok ? 'Të dhënat e kompanisë u ruajtën.' : r.data.error || 'Nuk u ruajtën.'); if (r.ok) refresh()
  }
  async function addCode(fd: FormData) {
    const r = await api('/api/dashboard/promo-codes', 'POST', { code: fd.get('code'), priceEur: fd.get('priceEur'), maxUses: fd.get('maxUses') || null, expiresAt: fd.get('expiresAt') || null })
    if (r.ok) setCodes((p) => [r.data.code, ...p]); notify(r.ok ? 'Kodi u krijua.' : r.data.error || 'Kodi nuk u krijua.')
  }
  async function toggleCode(c: any) {
    const r = await api(`/api/dashboard/promo-codes/${c.id}`, 'PATCH', { active: !c.active })
    if (r.ok) setCodes((p) => p.map((x) => (x.id === c.id ? { ...x, active: !c.active } : x)))
  }
  async function delCode(c: any) {
    if (!confirm(`Fshi kodin ${c.code}?`)) return
    const r = await api(`/api/dashboard/promo-codes/${c.id}`, 'DELETE')
    if (r.ok) setCodes((p) => p.filter((x) => x.id !== c.id))
  }
  const setBank = (i: number, k: string, v: string) => setBs({ ...bs, bankAccounts: bs.bankAccounts.map((x: any, j: number) => (j === i ? { ...x, [k]: v } : x)) })
  const who = (id: string, fallback: string) => data.customers.find((c: any) => c.participantId === id)?.name || fallback

  return (
    <div>
      <div className="stats"><Kpi value={`€${revenue}`} label="Të ardhura gjithsej" /><Kpi value={awaiting} label="Fatura në pritje" /><Kpi value={`€${live}`} label="Çmimi aktual / vit" sub={pf.promoActive ? 'promocion aktiv' : 'çmim standard'} /></div>
      <div className="subtabs">
        {([['invoices', `Faturat (${data.invoices.length})`], ['pricing', 'Çmimet & kodet'], ['company', 'Kompania & bankat'], ['payments', 'Pagesat']] as [Sub, string][]).map(([k, l]) =>
          <button key={k} className={`subtab ${sub === k ? 'active' : ''}`} onClick={() => setSub(k)}>{l}</button>)}
      </div>

      {sub === 'invoices' && (
        <Panel flush>
          {data.invoices.length === 0 ? <Empty>Ende s'ka fatura.</Empty> : (
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Numri</th><th>Klienti</th><th>Shuma</th><th>Periudha</th><th>Mënyra</th><th>Statusi</th><th></th></tr></thead>
              <tbody>{data.invoices.slice(0, 60).map((i: any) => (
                <tr key={i.id}>
                  <td><strong>{i.number}</strong><div className="faint" style={{ fontSize: 12 }}>{dd(i.issuedAt)}</div></td>
                  <td>{who(i.participantId, i.buyerName)}</td><td>{eur(i.grossCents)}</td><td>{i.months} muaj</td>
                  <td>{i.method === 'card' ? '💳 kartë' : '🏦 bankë'}</td>
                  <td><Badge tone={i.status === 'paid' ? 'ok' : i.status === 'void' ? '' : new Date(i.dueAt) < new Date() ? 'bad' : 'warn'}>{i.status === 'paid' ? 'paguar' : i.status === 'void' ? 'anuluar' : new Date(i.dueAt) < new Date() ? 'ka kaluar afatin' : 'në pritje'}</Badge></td>
                  <td><div className="row" style={{ justifyContent: 'flex-end' }}>
                    <a className="btn btn-sm" href={`/api/dashboard/invoices/${i.id}?kind=invoice`} target="_blank">Faturë</a>
                    <a className="btn btn-sm" href={`/api/dashboard/invoices/${i.id}?kind=contract`} target="_blank">Kontratë</a>
                    {i.status === 'issued' && <button className="btn btn-primary btn-sm" onClick={() => markPaid(i)}>Shëno si paguar</button>}
                    {i.status === 'issued' && <button className="btn btn-danger btn-sm" onClick={() => voidInv(i)}>Anulo</button>}
                  </div></td>
                </tr>))}</tbody></table></div>
          )}
        </Panel>
      )}

      {sub === 'pricing' && (
        <div className="stack-lg" style={{ maxWidth: 720 }}>
          <Panel title="Çmimi vjetor dhe promocioni" action={<Badge tone="brand">Klientët paguajnë tani €{live} / vit</Badge>}>
            <div className="stack">
              <label className="label">Çmimi standard (€ / vit)<input className="input" type="number" min={1} value={pf.standardPriceEur} onChange={(e) => setPf({ ...pf, standardPriceEur: e.target.value })} /></label>
              <label className="row" style={{ fontSize: 13 }}><input type="checkbox" checked={pf.promoActive} onChange={(e) => setPf({ ...pf, promoActive: e.target.checked })} /> Promocioni është i NDEZUR (shfaqet në faqen kryesore dhe aplikohet automatikisht)</label>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <label className="label grow">Çmimi promocional (€)<input className="input" type="number" min={1} value={pf.promoPriceEur} onChange={(e) => setPf({ ...pf, promoPriceEur: e.target.value })} /></label>
                <label className="label grow">Etiketa<input className="input" value={pf.promoLabel} onChange={(e) => setPf({ ...pf, promoLabel: e.target.value })} placeholder="p.sh. Black Friday" /></label>
                <label className="label grow">Mbaron më<input className="input" type="date" value={pf.promoEndsAt} onChange={(e) => setPf({ ...pf, promoEndsAt: e.target.value })} /></label>
              </div>
              <div><button className="btn btn-primary" onClick={savePricing}>Ruaj çmimet</button></div>
              <p className="hint">Çmimi që sheh klienti kyçet te fatura e tij. Rinovimet përdorin çmimin që është aktiv në atë moment.</p>
            </div>
          </Panel>
          <Panel title="Kode promocionale">
            <form action={addCode} className="row wrap" style={{ alignItems: 'flex-end', marginBottom: 14 }}>
              <label className="label" style={{ width: 140 }}>Kodi<input className="input" name="code" placeholder="MIK500" required /></label>
              <label className="label" style={{ width: 90 }}>Çmimi €<input className="input" name="priceEur" type="number" min={1} required /></label>
              <label className="label" style={{ width: 100 }}>Max përdorime<input className="input" name="maxUses" type="number" min={1} placeholder="∞" /></label>
              <label className="label" style={{ width: 150 }}>Skadon<input className="input" name="expiresAt" type="date" /></label>
              <button className="btn btn-primary" type="submit">Krijo</button>
            </form>
            {codes.length === 0 && <span className="faint">Ende s'ka kode.</span>}
            {codes.map((c) => (
              <div key={c.id} className="lead-row"><div className="row-between wrap">
                <div className="row"><strong className="mono">{c.code}</strong><Badge tone="info">€{c.priceEur}</Badge><span className="faint" style={{ fontSize: 12 }}>{c.uses}{c.maxUses ? `/${c.maxUses}` : ''} përdorime{c.expiresAt ? ` · deri ${dd(c.expiresAt)}` : ''}</span>{!c.active && <Badge>çaktivizuar</Badge>}</div>
                <div className="row"><button className="btn btn-sm" onClick={() => toggleCode(c)}>{c.active ? 'Çaktivizo' : 'Aktivizo'}</button><button className="btn btn-sm btn-danger" onClick={() => delCode(c)}>Fshi</button></div>
              </div></div>
            ))}
          </Panel>
        </div>
      )}

      {sub === 'company' && (
        <div style={{ maxWidth: 780 }}>
          <Panel title="Të dhënat e kompanisë për faturat dhe kontratat" action={<button className="btn btn-primary btn-sm" onClick={saveBilling}>Ruaj</button>}>
            <div className="stack">
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <label className="label grow">Emri i kompanisë<input className="input" value={bs.companyName} onChange={(e) => setBs({ ...bs, companyName: e.target.value })} /></label>
                <label className="label grow">NIPT / NUI<input className="input" value={bs.taxId} onChange={(e) => setBs({ ...bs, taxId: e.target.value })} /></label>
              </div>
              <label className="label">Adresa ligjore<input className="input" value={bs.legalAddress} onChange={(e) => setBs({ ...bs, legalAddress: e.target.value })} /></label>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <label className="label grow">Email faturimi<input className="input" value={bs.email} onChange={(e) => setBs({ ...bs, email: e.target.value })} /></label>
                <label className="label grow">Telefon<input className="input" value={bs.phone} onChange={(e) => setBs({ ...bs, phone: e.target.value })} /></label>
                <label className="label grow">Faqja<input className="input" value={bs.website} onChange={(e) => setBs({ ...bs, website: e.target.value })} /></label>
              </div>
              <div className="eyebrow">Llogaritë bankare (dalin te faturat dhe te email-i i transfertës)</div>
              {bs.bankAccounts.map((a: any, i: number) => (
                <div key={i} className="card stack" style={{ background: 'var(--surface-2)', boxShadow: 'none', padding: 12 }}>
                  <div className="row" style={{ alignItems: 'flex-start' }}>
                    <label className="label grow">Banka<input className="input" value={a.bankName || ''} onChange={(e) => setBank(i, 'bankName', e.target.value)} /></label>
                    <label className="label grow">Pronari i llogarisë<input className="input" value={a.accountHolder || ''} onChange={(e) => setBank(i, 'accountHolder', e.target.value)} /></label>
                  </div>
                  <div className="row" style={{ alignItems: 'flex-start' }}>
                    <label className="label grow" style={{ flex: 2 }}>IBAN / numri i llogarisë<input className="input" value={a.iban || ''} onChange={(e) => setBank(i, 'iban', e.target.value)} /></label>
                    <label className="label grow">SWIFT/BIC<input className="input" value={a.swift || ''} onChange={(e) => setBank(i, 'swift', e.target.value)} /></label>
                    <label className="label" style={{ width: 80 }}>Monedha<input className="input" value={a.currency || 'EUR'} onChange={(e) => setBank(i, 'currency', e.target.value)} /></label>
                    <button className="btn btn-sm btn-danger" style={{ marginTop: 22 }} onClick={() => setBs({ ...bs, bankAccounts: bs.bankAccounts.filter((_: any, j: number) => j !== i) })}>✕</button>
                  </div>
                </div>
              ))}
              <div><button className="btn btn-sm" onClick={() => setBs({ ...bs, bankAccounts: [...bs.bankAccounts, { bankName: '', accountHolder: bs.companyName, iban: '', swift: '', currency: 'EUR' }] })}>+ Shto llogari bankare</button></div>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <label className="label grow">Periudhat e ofruara (muaj)<input className="input" value={bs.allowedMonths} onChange={(e) => setBs({ ...bs, allowedMonths: e.target.value })} placeholder="12 ose 6,12,24" /><span className="hint">Çmimi = çmimi vjetor × muaj ÷ 12.</span></label>
                <label className="label grow">TVSH %<input className="input" type="number" value={bs.vatRate} onChange={(e) => setBs({ ...bs, vatRate: e.target.value })} /></label>
                <label className="label grow">Afati i pagesës (ditë)<input className="input" type="number" value={bs.dueDays} onChange={(e) => setBs({ ...bs, dueDays: e.target.value })} /></label>
              </div>
              <label className="row" style={{ fontSize: 13 }}><input type="checkbox" checked={bs.pricesIncludeVat} onChange={(e) => setBs({ ...bs, pricesIncludeVat: e.target.checked })} /> Çmimet e përfshijnë tashmë TVSH-në</label>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <label className="label grow">Prefiksi i faturës<input className="input" value={bs.invoicePrefix} onChange={(e) => setBs({ ...bs, invoicePrefix: e.target.value })} /></label>
                <label className="label grow" style={{ flex: 2 }}>Titulli i dokumentit para pagesës<input className="input" value={bs.invoiceTitle} onChange={(e) => setBs({ ...bs, invoiceTitle: e.target.value })} /><span className="hint">Lëre "Proforma Invoice" për përkthim automatik sipas gjuhës së klientit.</span></label>
              </div>
              <label className="label">Shënim në fund të faturës<textarea className="textarea" style={{ minHeight: 60 }} value={bs.invoiceNotes} onChange={(e) => setBs({ ...bs, invoiceNotes: e.target.value })} /></label>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <label className="label grow">Qyteti i kontratës<input className="input" value={bs.contractCity} onChange={(e) => setBs({ ...bs, contractCity: e.target.value })} /></label>
                <label className="label grow" style={{ flex: 2 }}>Ligji i zbatueshëm<input className="input" value={bs.governingLaw} onChange={(e) => setBs({ ...bs, governingLaw: e.target.value })} /></label>
              </div>
              <label className="label">Teksti i kontratës (opsional)
                <textarea className="textarea" style={{ minHeight: 120 }} value={bs.contractTemplate} onChange={(e) => setBs({ ...bs, contractTemplate: e.target.value })} placeholder="Bosh = shablloni standard në gjuhën e klientit (EN/SQ/DE/IT). Nëse e plotëson, përdoret ky tekst për të gjithë klientët." />
              </label>
            </div>
          </Panel>
        </div>
      )}

      {sub === 'payments' && (
        <Panel flush>
          {data.payments.length === 0 ? <Empty>Ende s'ka pagesa.</Empty> : (
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Data</th><th>Klienti</th><th>Shuma</th><th>Periudha</th><th>Mënyra</th><th>Qasje deri</th></tr></thead>
              <tbody>{data.payments.slice(0, 60).map((p: any) => (
                <tr key={p.id}><td>{dt(p.createdAt)}</td><td>{who(p.participantId, p.participantId)}</td><td><strong>€{p.amountEur}</strong>{p.promoCode && <span className="faint"> · {p.promoCode}</span>}</td><td>{p.months} muaj</td><td>{p.provider === 'pok' ? 'kartë (POK)' : p.provider === 'mock' ? 'test' : 'manuale'}</td><td>{dd(p.periodEnd)}</td></tr>))}</tbody></table></div>
          )}
        </Panel>
      )}
    </div>
  )
}
