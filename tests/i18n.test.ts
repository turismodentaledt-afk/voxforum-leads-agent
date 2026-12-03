import { describe, it, expect } from 'vitest'
import { dict, fmt, plural, monthsText, localeOfParticipant } from '@/lib/i18n'
import { en } from '@/lib/i18n/en'
import { sq } from '@/lib/i18n/sq'
import { de } from '@/lib/i18n/de'
import { it as itDict } from '@/lib/i18n/it'

// Mmbledh çelësat rekursivisht — çdo gjuhë duhet të ketë TË NJËJTËT çelësa dhe placeholder-a.
function flatten(obj: any, prefix = ''): Record<string, string> {
  return Object.entries(obj).reduce((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k
    return typeof v === 'object' && v ? { ...acc, ...flatten(v, key) } : { ...acc, [key]: String(v) }
  }, {} as Record<string, string>)
}
const placeholders = (s: string) => (s.match(/\{\{?\w+\}?\}/g) || []).sort().join(',')

describe('fjalorët', () => {
  const base = flatten(en)
  for (const [name, d] of [['sq', sq], ['de', de], ['it', itDict]] as const) {
    it(`${name}: të njëjtët çelësa dhe placeholder-a si anglishtja`, () => {
      const f = flatten(d)
      expect(Object.keys(f).sort()).toEqual(Object.keys(base).sort())
      for (const k of Object.keys(base)) {
        if (k.startsWith('ai.') || k === 'langName') continue
        expect(placeholders(f[k]), `${name}:${k}`).toBe(placeholders(base[k]))
      }
    })
    it(`${name}: asnjë vlerë nuk është bosh`, () => {
      for (const [k, v] of Object.entries(flatten(d))) expect(v.trim().length, `${name}:${k}`).toBeGreaterThan(0)
    })
  }
  it('kontrata ka të 11 nenet në çdo gjuhë', () => {
    for (const d of [en, sq, de, itDict]) expect((d.contract.template.match(/^## /gm) || []).length).toBe(11)
  })
})

describe('ndihmësit', () => {
  it('fmt dhe plural', () => {
    expect(fmt('Hi {name}', { name: 'Ana' })).toBe('Hi Ana')
    expect(fmt('{x}', {})).toBe('{x}')
    expect(plural(en.email.leads.subject, 1)).toBe('1 new contact for you')
    expect(plural(en.email.leads.subject, 3)).toBe('3 new contacts for you')
    expect(monthsText('de', 12)).toBe('12 Monate')
    expect(monthsText('it', 1)).toBe('1 mese')
  })
  it('gjuha e klientit: zgjedhja e tij > vendi i kërkimit > anglisht', () => {
    expect(localeOfParticipant({ locale: 'it', serviceProfile: { countryCode: 'DE' } })).toBe('it')
    expect(localeOfParticipant({ locale: null, serviceProfile: { countryCode: 'DE' } })).toBe('de')
    expect(localeOfParticipant({ locale: null, serviceProfile: { countryCode: 'AL' } })).toBe('sq')
    expect(localeOfParticipant({ locale: 'xx', serviceProfile: null })).toBe('en')
    expect(localeOfParticipant(null)).toBe('en')
  })
  it('dict e panjohur kthen anglisht', () => expect(dict('zz' as any)).toBe(en))
})
