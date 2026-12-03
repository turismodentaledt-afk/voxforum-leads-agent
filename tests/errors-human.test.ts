import { describe, it, expect } from 'vitest'
import { explainError } from '@/lib/errors-human'

describe('gabimet në gjuhë njerëzore', () => {
  const cases: [string, RegExp][] = [
    ['quota: Your account has run out of searches.', /kuota e SerpApi/],
    ['Invalid API key. Your API key should be here', /çelësin/],
    ['429 Too Many Requests rate limit reached for tokens per minute', /ngadalësua/],
    ['Unsupported `Atlantis` location - location parameter', /Qyteti/],
    ['The domain is not verified. Add DNS records', /domeni i dërguesit/],
    ['AI qualification unavailable (Groq returned invalid JSON)', /vlerësimi me AI/],
    ['fetch failed ENOTFOUND api.serpapi.com', /Lidhja me një shërbim/],
    ["Can't reach database server at db.supabase.co:5432 (P1001)", /Databaza nuk u arrit/],
    ['The table `public.Invoice` does not exist (P2021)', /schema-update/],
    ['blocked: address opted out (suppression list)', /çregjistr|kërkuar të mos kontaktohet/],
  ]
  for (const [raw, expected] of cases) {
    it(`"${raw.slice(0, 40)}…"`, () => {
      const h = explainError(raw)
      expect(h.title + h.why + h.action).toMatch(expected)
      // asnjë kod i papërpunuar nuk del te titulli
      expect(h.title).not.toMatch(/P\d{4}|ENOTFOUND|HTTP \d{3}|undefined|\[object/)
      expect(h.action.length).toBeGreaterThan(10)
    })
  }
  it('gabim i panjohur ka përgjigje të sjellshme me hapa', () => {
    const h = explainError('zzz weird thing')
    expect(h.title).toMatch(/papritur/)
    expect(h.action).toMatch(/Logs/)
  })
  it('bosh', () => expect(explainError('').title).toBeTruthy())
})
