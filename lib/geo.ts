// ============================================================================
// GJEOGRAFIA E KËRKIMIT — një burim i vetëm i së vërtetës për vendin/qytetin.
// Më parë "vendi" ishte tekst i lirë (p.sh. "Gjermani", "Shqipëri") që i kalonte SerpApi pa kontroll → lokacione
// të panjohura, rezultate bosh në heshtje. Tani: vendi zgjidhet nga lista (kod ISO), qyteti është tekst,
// dhe nga vendi nxirren automatikisht: emri standard (anglisht) për Google, "gl", dhe GJUHA e sistemit (sq/de/it/en).
// ============================================================================

export type Locale = 'en' | 'sq' | 'de' | 'it'
export const LOCALES: { code: Locale; label: string }[] = [
  { code: 'en', label: 'English' }, { code: 'sq', label: 'Shqip' }, { code: 'de', label: 'Deutsch' }, { code: 'it', label: 'Italiano' },
]

export interface Country { code: string; name: string; locale: Locale }

// [ISO2, emri në anglisht, gjuha e sistemit]. Gjuhët jo të mbështetura bien në 'en'.
const RAW: [string, string, Locale][] = [
  ['AL', 'Albania', 'sq'], ['XK', 'Kosovo', 'sq'], ['DE', 'Germany', 'de'], ['AT', 'Austria', 'de'], ['CH', 'Switzerland', 'de'],
  ['LI', 'Liechtenstein', 'de'], ['IT', 'Italy', 'it'], ['SM', 'San Marino', 'it'], ['VA', 'Vatican City', 'it'],
  ['GB', 'United Kingdom', 'en'], ['IE', 'Ireland', 'en'], ['US', 'United States', 'en'], ['CA', 'Canada', 'en'], ['AU', 'Australia', 'en'], ['NZ', 'New Zealand', 'en'],
  ['FR', 'France', 'en'], ['ES', 'Spain', 'en'], ['PT', 'Portugal', 'en'], ['NL', 'Netherlands', 'en'], ['BE', 'Belgium', 'en'], ['LU', 'Luxembourg', 'en'],
  ['GR', 'Greece', 'en'], ['CY', 'Cyprus', 'en'], ['MT', 'Malta', 'en'], ['MK', 'North Macedonia', 'en'], ['ME', 'Montenegro', 'en'], ['RS', 'Serbia', 'en'],
  ['BA', 'Bosnia and Herzegovina', 'en'], ['HR', 'Croatia', 'en'], ['SI', 'Slovenia', 'en'], ['BG', 'Bulgaria', 'en'], ['RO', 'Romania', 'en'], ['HU', 'Hungary', 'en'],
  ['SK', 'Slovakia', 'en'], ['CZ', 'Czechia', 'en'], ['PL', 'Poland', 'en'], ['LT', 'Lithuania', 'en'], ['LV', 'Latvia', 'en'], ['EE', 'Estonia', 'en'],
  ['FI', 'Finland', 'en'], ['SE', 'Sweden', 'en'], ['NO', 'Norway', 'en'], ['DK', 'Denmark', 'en'], ['IS', 'Iceland', 'en'],
  ['UA', 'Ukraine', 'en'], ['MD', 'Moldova', 'en'], ['TR', 'Turkey', 'en'], ['IL', 'Israel', 'en'], ['AE', 'United Arab Emirates', 'en'], ['SA', 'Saudi Arabia', 'en'],
  ['QA', 'Qatar', 'en'], ['KW', 'Kuwait', 'en'], ['EG', 'Egypt', 'en'], ['MA', 'Morocco', 'en'], ['TN', 'Tunisia', 'en'], ['ZA', 'South Africa', 'en'], ['NG', 'Nigeria', 'en'],
  ['KE', 'Kenya', 'en'], ['IN', 'India', 'en'], ['PK', 'Pakistan', 'en'], ['BD', 'Bangladesh', 'en'], ['CN', 'China', 'en'], ['JP', 'Japan', 'en'], ['KR', 'South Korea', 'en'],
  ['SG', 'Singapore', 'en'], ['MY', 'Malaysia', 'en'], ['TH', 'Thailand', 'en'], ['VN', 'Vietnam', 'en'], ['ID', 'Indonesia', 'en'], ['PH', 'Philippines', 'en'],
  ['MX', 'Mexico', 'en'], ['BR', 'Brazil', 'en'], ['AR', 'Argentina', 'en'], ['CL', 'Chile', 'en'], ['CO', 'Colombia', 'en'], ['PE', 'Peru', 'en'],
]

export const COUNTRIES: Country[] = RAW.map(([code, name, locale]) => ({ code, name, locale })).sort((a, b) => a.name.localeCompare(b.name))
const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

// Pseudonime (shqip/gjermanisht/italisht/shkurtime) për të njohur të dhëna të vjetra me tekst të lirë.
const ALIASES: Record<string, string> = {
  'shqiperi': 'AL', 'shqiperia': 'AL', 'shqipnia': 'AL', 'albanien': 'AL', 'albania': 'AL',
  'kosove': 'XK', 'kosova': 'XK', 'kosovo': 'XK',
  'gjermani': 'DE', 'gjermania': 'DE', 'deutschland': 'DE', 'germania': 'DE', 'germany': 'DE',
  'itali': 'IT', 'italia': 'IT', 'italien': 'IT', 'italy': 'IT',
  'austri': 'AT', 'austria': 'AT', 'osterreich': 'AT', 'zvicer': 'CH', 'zvicra': 'CH', 'schweiz': 'CH', 'svizzera': 'CH', 'switzerland': 'CH',
  'franc': 'FR', 'franca': 'FR', 'france': 'FR', 'frankreich': 'FR', 'francia': 'FR',
  'spanje': 'ES', 'spanja': 'ES', 'spain': 'ES', 'spanien': 'ES', 'spagna': 'ES',
  'britani e madhe': 'GB', 'anglia': 'GB', 'angli': 'GB', 'uk': 'GB', 'england': 'GB', 'united kingdom': 'GB', 'grossbritannien': 'GB', 'regno unito': 'GB',
  'sba': 'US', 'usa': 'US', 'united states': 'US', 'amerika': 'US',
  'belgjike': 'BE', 'belgjika': 'BE', 'belgium': 'BE', 'belgien': 'BE', 'belgio': 'BE',
  'holande': 'NL', 'holanda': 'NL', 'netherlands': 'NL', 'niederlande': 'NL', 'paesi bassi': 'NL',
  'maqedoni': 'MK', 'maqedonia': 'MK', 'maqedoni e veriut': 'MK', 'north macedonia': 'MK',
  'mal i zi': 'ME', 'montenegro': 'ME', 'turqi': 'TR', 'turqia': 'TR', 'turkey': 'TR', 'turkiye': 'TR', 'turchia': 'TR',
  'greqi': 'GR', 'greqia': 'GR', 'greece': 'GR', 'griechenland': 'GR', 'grecia': 'GR',
  'serbi': 'RS', 'serbia': 'RS', 'kroaci': 'HR', 'croatia': 'HR', 'sloveni': 'SI', 'slovenia': 'SI',
  'rumani': 'RO', 'bullgari': 'BG', 'poloni': 'PL', 'zvicra e gjermanishtes': 'CH',
}

function fold(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function getCountry(code?: string | null): Country | null {
  return code ? BY_CODE.get(code.toUpperCase()) ?? null : null
}

// Gjen vendin nga tekst i lirë (e vjetër) — për përputhshmëri me profile para ndryshimit.
export function findCountryByText(text: string): Country | null {
  const f = fold(text)
  if (!f) return null
  const direct = ALIASES[f]
  if (direct) return BY_CODE.get(direct) ?? null
  for (const c of COUNTRIES) if (fold(c.name) === f) return c
  return null
}

export interface ResolvedLocation {
  countryCode: string | null
  countryName: string | null
  city: string | null
  locale: Locale
  searchName: string // emri standard për SerpApi "location": "Berlin, Germany" ose "Germany"
  gl: string | null
  hl: Locale
}

// Zgjidh vendndodhjen e një profili: përparësi kodit ISO + qytetit; përndryshe analizon "location" të vjetër ("Qyteti, Vendi").
export function resolveLocation(p: { countryCode?: string | null; city?: string | null; location?: string | null }): ResolvedLocation {
  let country = getCountry(p.countryCode)
  let city = (p.city || '').trim() || null

  if (!country && p.location) {
    const parts = p.location.split(',').map((s) => s.trim()).filter(Boolean)
    const last = parts[parts.length - 1]
    country = (last && findCountryByText(last)) || null
    if (country) city = parts.length > 1 ? parts.slice(0, -1).join(', ') : null
    else if (parts.length === 1) city = parts[0] // vetëm një emër qyteti i panjohur
    else if (parts.length > 1) city = parts[0]
  }
  const countryName = country?.name ?? null
  const searchName = city && countryName ? `${city}, ${countryName}` : city || countryName || ''
  const glRaw = country?.code.toLowerCase() ?? null
  const gl = glRaw === 'gb' ? 'uk' : glRaw // SerpApi përdor "uk" për Mbretërinë e Bashkuar
  const locale = country?.locale ?? 'en'
  return { countryCode: country?.code ?? null, countryName, city, locale, searchName, gl, hl: locale }
}

// Qytetet kryesore kur përdoruesi zgjedh vetëm vendin (pa qytet) — kërkim në disa qytete, jo "vend i tërë".
export const MAIN_CITIES: Record<string, string[]> = {
  AL: ['Tirana', 'Durrës', 'Vlorë', 'Shkodër'], XK: ['Pristina', 'Prizren', 'Peja'], DE: ['Berlin', 'Munich', 'Hamburg', 'Frankfurt'],
  IT: ['Milan', 'Rome', 'Turin', 'Naples'], CH: ['Zurich', 'Geneva', 'Basel'], AT: ['Vienna', 'Graz', 'Linz'], FR: ['Paris', 'Lyon', 'Marseille'],
  ES: ['Madrid', 'Barcelona', 'Valencia'], GB: ['London', 'Manchester', 'Birmingham'], BE: ['Brussels', 'Antwerp'], NL: ['Amsterdam', 'Rotterdam'],
  MK: ['Skopje', 'Tetovo'], ME: ['Podgorica'], TR: ['Istanbul', 'Ankara', 'Izmir'], GR: ['Athens', 'Thessaloniki'], US: ['New York', 'Los Angeles', 'Chicago'],
}

export function localeFromCountryCode(code?: string | null): Locale {
  return getCountry(code)?.locale ?? 'en'
}

export function isLocale(x: unknown): x is Locale {
  return x === 'en' || x === 'sq' || x === 'de' || x === 'it'
}
