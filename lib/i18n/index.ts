import { en, type Dict } from './en'
import { sq } from './sq'
import { de } from './de'
import { it } from './it'
import { isLocale, resolveLocation, type Locale } from '../geo'

export type { Dict, Locale }
const DICTS: Record<Locale, Dict> = { en, sq, de, it }

export function dict(locale: Locale | string | null | undefined): Dict {
  return isLocale(locale) ? DICTS[locale] : en
}

// Zëvendëson {emri} në një string. Vlerat e papërcaktuara lihen siç janë.
export function fmt(str: string, vars: Record<string, string | number> = {}): string {
  return str.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`))
}

export function plural(forms: { one: string; many: string }, n: number, vars: Record<string, string | number> = {}): string {
  return fmt(n === 1 ? forms.one : forms.many, { n, ...vars })
}

export function monthsText(locale: Locale, n: number): string {
  return plural(dict(locale).month, n)
}
export function daysText(locale: Locale, n: number): string {
  return plural(dict(locale).day, n)
}

// Gjuha e një klienti: zgjedhja e tij e shprehur (account) -> gjuha e vendit ku kërkon lead -> anglisht.
export function localeOfParticipant(p: {
  locale?: string | null
  serviceProfile?: { countryCode?: string | null; city?: string | null; location?: string | null } | null
} | null | undefined): Locale {
  if (p && isLocale(p.locale)) return p.locale
  if (p?.serviceProfile) return resolveLocation(p.serviceProfile).locale
  return 'en'
}
