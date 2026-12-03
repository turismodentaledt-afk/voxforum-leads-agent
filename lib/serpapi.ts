import { isValidPhoneMatch } from './contact-scraper'
import { resolveLocation, MAIN_CITIES, type ResolvedLocation } from './geo'

const SERPAPI_KEY = process.env.SERPAPI_KEY || ''

// Domain-e që përjashtohen gjithmonë — duam website zyrtarë kompanish,
// jo profile sociale (siç u kërkua qartë).
const EXCLUDED_DOMAINS = [
  'facebook.com', 'instagram.com', 'youtube.com', 'linkedin.com',
  'tiktok.com', 'twitter.com', 'x.com', 'pinterest.com',
  'wikipedia.org', 'yelp.com', 'tripadvisor.com',
  // Media/listë/direktori — shfaqen shpesh në kërkime industrie por
  // s'JANË vetë kompani (janë artikuj/lista/profile PËR kompani të tjera).
  'forbes.com', 'bloomberg.com', 'statista.com', 'crunchbase.com',
  'f6s.com', 'owler.com', 'zoominfo.com', 'dnb.com', 'glassdoor.com',
  'indeed.com', 'similarweb.com', 'pitchbook.com', 'craft.co',
]

// Rrugë URL-je që tregojnë qartë artikull/blog/përkufizim, JO faqe
// zyrtare kompanie — p.sh. skylineatlas.com/forum/what-is-a-real-estate-
// developer (artikull që SHPJEGON industrinë, jo vetë një zhvillues).
const JUNK_PATH_PATTERNS = [
  /\/forum\//i, /\/blog\//i, /\/wiki\//i, /\/news\//i, /\/articles?\//i,
  /\/what-is-/i, /\/guide[s]?\//i, /\/lists?\//i, /\/definition/i,
  /\/glossary/i, /\/resources?\//i,
]

function hasJunkPath(url: string): boolean {
  return JUNK_PATH_PATTERNS.some((p) => p.test(url))
}

export interface CompanyResult {
  name: string
  website: string
  // Kontakt i gjetur QË TE VETË KËRKIMI, para se të vizitohet website-i —
  // burim shtesë me besueshmëri të lartë (shih më poshtë).
  phone?: string
  email?: string
  // Metadata nga Google Maps — sinjal i lirë për kualifikim (kategoria e
  // biznesit tregon shpesh nëse është konkurrent ose jo-relevant).
  category?: string
  address?: string
  rating?: number
  reviews?: number
}

function extractSnippetContact(snippet: string): { phone?: string; email?: string } {
  const result: { phone?: string; email?: string } = {}
  const emailMatch = snippet.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
  if (emailMatch) result.email = emailMatch[0].toLowerCase()

  for (const m of snippet.matchAll(/(\+?\d[\d\s().-]{7,}\d)/g)) {
    if (isValidPhoneMatch(m[0])) {
      result.phone = m[0].trim()
      break
    }
  }
  return result
}

export class SerpApiError extends Error {
  constructor(message: string, public kind: 'quota' | 'auth' | 'location' | 'network' | 'other') {
    super(message)
  }
}

type LocInput = string | ResolvedLocation | undefined
function toLoc(location: LocInput): ResolvedLocation | undefined {
  if (!location) return undefined
  return typeof location === 'string' ? resolveLocation({ location }) : location
}

// Thirrje me trajtim të vërtetë të gabimeve. Më parë një gabim i SerpApi (kuota mbaroi, çelës i gabuar,
// lokacion i panjohur) kthehej si "0 rezultate" në heshtje dhe klienti merrte "nuk u gjet asgjë".
async function callSerpApi(params: URLSearchParams): Promise<any> {
  if (!SERPAPI_KEY) throw new SerpApiError('SERPAPI_KEY missing', 'auth')
  let res: Response
  try {
    res = await fetch(`https://serpapi.com/search.json?${params}`, { signal: AbortSignal.timeout(25_000) })
  } catch (e: any) {
    throw new SerpApiError(`network: ${e?.message || e}`, 'network')
  }
  let data: any = null
  try { data = await res.json() } catch { /* body jo-JSON */ }
  const msg: string = String(data?.error || '')
  if (msg) {
    if (/hasn't returned any results|no results|did not return any results/i.test(msg)) return {} // bosh = normal
    if (/run out of searches|plan|limit|quota/i.test(msg)) throw new SerpApiError(msg, 'quota')
    if (/invalid api key|api key/i.test(msg)) throw new SerpApiError(msg, 'auth')
    if (/location/i.test(msg)) throw new SerpApiError(msg, 'location')
    throw new SerpApiError(msg, 'other')
  }
  if (!res.ok) throw new SerpApiError(`HTTP ${res.status}`, res.status === 401 || res.status === 403 ? 'auth' : res.status === 429 ? 'quota' : 'other')
  return data
}

async function fetchLocalResults(query: string, locationName: string, gl?: string | null, hl: string = 'en'): Promise<{ results: CompanyResult[]; rawCount: number }> {
  const params = new URLSearchParams({
    engine: 'google_local', q: query, hl, google_domain: 'google.com', api_key: SERPAPI_KEY,
  })
  params.set('location', locationName)
  if (gl) params.set('gl', gl)

  const data = await callSerpApi(params)
  const raw = data.local_results || []
  const results: CompanyResult[] = raw
    .filter((r: any) => r.website && !isExcludedDomain(r.website) && !hasJunkPath(r.website))
    .map((r: any) => ({
      name: r.title,
      website: normalizeUrl(r.website),
      // Google Local shpesh e ka VETË telefonin (nga Google Maps) —
      // besueshmëri e lartë, s'ka nevojë skanimi shtesë për ta konfirmuar.
      phone: r.phone && isValidPhoneMatch(r.phone) ? r.phone : undefined,
      category: typeof r.type === 'string' ? r.type : Array.isArray(r.types) ? r.types.join(', ') : undefined,
      address: typeof r.address === 'string' ? r.address : undefined,
      rating: typeof r.rating === 'number' ? r.rating : undefined,
      reviews: typeof r.reviews === 'number' ? r.reviews : undefined,
    }))
  return { results, rawCount: raw.length }
}

// I RI: funksioni bazë, i përbashkët nga TË DY engine-t (Sponsor + Participant).
// 1 SERPAPI_KEY e vetme, siç u kërkua eksplicit — asnjë çelës i veçantë
// për sponsor/participant. Gjurmueshmëria bëhet te SearchLog, jo te çelësi.
//
// STRATEGJI (rregulluar sipas modelit Wine/Luminedent, që PROVOI të japë
// kompani reale pa AI): nëse lokacioni është VEND I TËRË (gjendet te
// CITY_DATABASE), kërkojmë google_local NËPËR DISA QYTETE KRYESORE (jo
// kërkim organik të gjerë mbarëkombëtar, i cili dominohet nga media/
// direktori). Nëse lokacioni tashmë ËSHTË qytet specifik (nuk gjendet te
// CITY_DATABASE), përdorim google_local direkt për atë qytet, siç ishte.
// Kërkimi organik mbetet VETËM si mundësi e fundit, nëse asnjë qytet s'jep
// rezultat (rrallë) — jo më rruga kryesore.
export async function rawSearch(
  query: string,
  location?: LocInput
): Promise<{ results: CompanyResult[]; resultsCount: number; engineUsed?: string; notes: string[] }> {
  const loc = toLoc(location)
  const notes: string[] = []
  const hl = loc?.hl ?? 'en'

  // Plan kërkimi: qytet i caktuar -> vetëm ai; vetëm vend -> qytetet kryesore të vendit; asgjë e njohur -> emri i lirë.
  let citiesToTry: string[] = []
  if (loc?.city && loc.countryName) citiesToTry = [`${loc.city}, ${loc.countryName}`]
  else if (loc?.countryCode && MAIN_CITIES[loc.countryCode]) citiesToTry = MAIN_CITIES[loc.countryCode].map((c) => `${c}, ${loc.countryName}`)
  else if (loc?.searchName) citiesToTry = [loc.searchName]

  const aggregated: CompanyResult[] = []
  const seenWebsites = new Set<string>()
  let totalRawCount = 0

  for (const place of citiesToTry) {
    let batch: { results: CompanyResult[]; rawCount: number }
    try {
      batch = await fetchLocalResults(query, place, loc?.gl, hl)
    } catch (e) {
      // Qytet i panjohur për Google -> provo në nivel vendi (një herë) në vend që të dështojë gjithçka.
      if (e instanceof SerpApiError && e.kind === 'location' && loc?.countryName && place !== loc.countryName) {
        notes.push(`Qyteti "${place}" nuk u njoh nga Google; kërkimi u bë në nivel vendi (${loc.countryName}).`)
        batch = await fetchLocalResults(query, loc.countryName, loc.gl, hl)
      } else throw e
    }
    totalRawCount += batch.rawCount
    for (const r of batch.results) {
      if (!seenWebsites.has(r.website)) { seenWebsites.add(r.website); aggregated.push(r) }
    }
    if (aggregated.length >= 25) break
  }

  if (aggregated.length > 0) return { results: aggregated, resultsCount: totalRawCount, engineUsed: 'google_local_city', notes }

  // Fallback i FUNDIT: kërkim organik i gjerë.
  const organicParams = new URLSearchParams({ engine: 'google', q: query, hl, google_domain: 'google.com', num: '20', api_key: SERPAPI_KEY })
  if (loc?.searchName) organicParams.set('location', loc.searchName)
  if (loc?.gl) organicParams.set('gl', loc.gl)
  let organicData: any = {}
  try { organicData = await callSerpApi(organicParams) } catch (e) {
    if (!(e instanceof SerpApiError && e.kind === 'location')) throw e
  }
  const organicRaw = organicData.organic_results || []
  const organicResults: CompanyResult[] = organicRaw
    .filter((r: any) => r.link && !isExcludedDomain(r.link) && !hasJunkPath(r.link))
    .map((r: any) => {
      const snippetContact = r.snippet ? extractSnippetContact(r.snippet) : {}
      return { name: r.title, website: normalizeUrl(r.link), ...snippetContact }
    })
  return { results: organicResults, resultsCount: organicRaw.length, engineUsed: 'google_organic_fallback', notes }
}

export interface JobResult {
  title: string
  company: string
  applyLink: string
  postedAt: string | null // tekst nga Google Jobs, p.sh. "3 days ago", "1 week ago"
}

// KËRKIM PUNËSH/INTERSHIPESH (Student Mode) — engine=google_jobs, i
// PAVARUR nga rawSearch (motori i kompanive). "chips=date_posted:month"
// është vetë mekanizmi që kërkove: rrotullohet automatikisht (nëse jemi
// shtator, mbulon ~gusht-shtator; tetorin e ardhshëm do mbulojë ~shtator-
// tetor, pa asnjë llogaritje date të personalizuar nga ana jonë). Kjo
// gjithashtu MBAN KOSTOT TË ULËTA: sa më i ngushtë filtri i freskisë, aq
// më pak/relevantë rezultate, jo skanim i çdo postimi historik që nga 2021.
export async function searchJobs(query: string, location?: LocInput): Promise<{ results: JobResult[]; resultsCount: number }> {
  const loc = toLoc(location)

  const params = new URLSearchParams({
    engine: 'google_jobs',
    q: query,
    hl: loc?.hl ?? 'en',
    google_domain: 'google.com',
    chips: 'date_posted:month', // VETËM postime të 30 ditëve të fundit
    api_key: SERPAPI_KEY,
  })
  if (loc?.searchName) params.set('location', loc.searchName)
  if (loc?.gl) params.set('gl', loc.gl)

  const data = await callSerpApi(params)
  const raw = data.jobs_results || []

  const results: JobResult[] = raw
    .map((j: any) => ({
      title: j.title || '',
      company: j.company_name || '',
      applyLink: j.apply_options?.[0]?.link || j.share_link || j.link || '',
      postedAt: j.detected_extensions?.posted_at || null,
    }))
    .filter((j: JobResult) => j.applyLink)

  return { results, resultsCount: raw.length }
}

export async function searchCompaniesDetailed(
  industryTerm: string,
  location: LocInput,
  excludeWebsites: string[]
): Promise<{ results: CompanyResult[]; notes: string[] }> {
  const { results, notes } = await rawSearch(industryTerm, location)
  return { results: results.filter((r) => !excludeWebsites.includes(r.website)), notes }
}

// Kompatibilitet: nënshkrimi i vjetër (radiusKm nuk përdoret kurrë realisht — hiqet nga logjika).
export async function searchCompanies(
  industry: string,
  location: LocInput,
  _radiusKm: number,
  excludeWebsites: string[]
): Promise<CompanyResult[]> {
  return (await searchCompaniesDetailed(industry, location, excludeWebsites)).results
}

function isExcludedDomain(url: string): boolean {
  return EXCLUDED_DOMAINS.some((d) => url.includes(d))
}

function normalizeUrl(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '').toLowerCase()
}

