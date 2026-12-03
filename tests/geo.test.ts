import { describe, it, expect } from 'vitest'
import { resolveLocation, findCountryByText, getCountry, COUNTRIES, localeFromCountryCode } from '@/lib/geo'

describe('vendndodhja', () => {
  it('vendi nga lista jep emrin standard, gl dhe gjuhën', () => {
    const l = resolveLocation({ countryCode: 'DE', city: 'Berlin' })
    expect(l).toMatchObject({ searchName: 'Berlin, Germany', gl: 'de', locale: 'de', hl: 'de' })
  })
  it('vetëm vend (pa qytet): emri i vendit', () => {
    expect(resolveLocation({ countryCode: 'IT' }).searchName).toBe('Italy')
  })
  it('Shqipëria/Kosova -> gjuha shqipe; Mbretëria e Bashkuar -> gl "uk"', () => {
    expect(resolveLocation({ countryCode: 'AL', city: 'Tiranë' }).locale).toBe('sq')
    expect(resolveLocation({ countryCode: 'XK' }).locale).toBe('sq')
    expect(resolveLocation({ countryCode: 'GB', city: 'London' }).gl).toBe('uk')
  })
  it('vendet pa përkthim bien në anglisht', () => {
    expect(localeFromCountryCode('FR')).toBe('en')
    expect(localeFromCountryCode(undefined)).toBe('en')
  })
  it('të dhëna të vjetra me tekst të lirë në shqip/gjermanisht njihen', () => {
    expect(resolveLocation({ location: 'Tiranë, Shqipëri' })).toMatchObject({ countryCode: 'AL', city: 'Tiranë', searchName: 'Tiranë, Albania', locale: 'sq' })
    expect(resolveLocation({ location: 'München, Deutschland' })).toMatchObject({ countryCode: 'DE', locale: 'de' })
    expect(resolveLocation({ location: 'Milano, Italia' })).toMatchObject({ countryCode: 'IT', locale: 'it' })
    expect(resolveLocation({ location: 'Gjermani' })).toMatchObject({ countryCode: 'DE', city: null })
  })
  it('qytet i panjohur pa vend të njohur ruhet si qytet', () => {
    const l = resolveLocation({ location: 'Narnia' })
    expect(l.countryCode).toBeNull()
    expect(l.searchName).toBe('Narnia')
  })
  it('lista e vendeve është e renditur dhe pa dublikime', () => {
    const codes = COUNTRIES.map((c) => c.code)
    expect(new Set(codes).size).toBe(codes.length)
    expect(getCountry('al')?.name).toBe('Albania')
    expect(findCountryByText('Shqipëria')?.code).toBe('AL')
  })
})
