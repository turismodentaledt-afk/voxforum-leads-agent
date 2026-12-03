// Vizitë e matur, e respektueshme, te website i kompanisë — për të nxjerrë
// email/telefon REAL. RESPEKTON robots.txt: nëse website thotë "mos më
// skano", kalojmë tek tjetri, pa u përpjekur ta anashkalojmë. NUK maskohet
// si njeri, NUK anashkalon mbrojtje — thjesht kërkesa të ngadalta, të
// identifikuara qartë (User-Agent), me pauzë mes tyre.
//
// STRATEGJI (2026, praktikë standarde për "contact scraping" B2B):
// 1) Faqet statike me gjasë më të lartë kontakti kontrollohen gjithmonë,
//    duke përfshirë /impressum — në Gjermani është E DETYRUESHME LIGJËRISHT
//    që çdo website biznesi ta ketë, dhe përmban gjithmonë email+telefon+
//    adresë reale (§5 TMG). Për kërkime drejt Gjermanisë kjo është burimi
//    më i besueshëm i vetëm.
// 2) Faqja kryesore skanohet edhe për LINQE që përmbajnë fjalë-kyçe
//    kontakti ("contact", "kontakt", "impressum", "about", "über") —
//    zbulim DINAMIK, jo vetëm hamendësim shtegu fiks — kështu kapen edhe
//    struktura jo-standarde URL-sh.
// 3) Nga çdo faqe e arritshme nxirren TË DYJA: (a) mailto:/tel: direkt nga
//    HTML-ja e papërpunuar — shumë më e besueshme se leximi i tekstit nga
//    AI, sepse është adresa që vetë kompania e ka vendosur si klikueshme;
//    (b) teksti i pastruar, për ekstraktim shtesë me AI (rasti kur emaili
//    shfaqet si tekst i thjeshtë, jo si mailto:).

export interface ScrapedContactPage {
  text: string | null       // tekst i kombinuar, për ekstraktim AI shtesë
  rawEmails: string[]       // gjetur direkt (mailto: + patterns në HTML) — besueshmëri e lartë
  rawPhones: string[]       // gjetur direkt (tel: + patterns në HTML) — besueshmëri e lartë
  businessName: string | null // emër i pastruar i kompanisë, nxjerrë nga VETË website-i (jo titulli i papërpunuar i SerpApi)
}

// Njohje e "email personal" (pattern emër.mbiemër@, si p.sh. giuseppe.rossi@
// azienda.it) — PËRDORET SI SINJAL PRIORITETI, JO SI FILTËR PËRJASHTUES.
// Nëse s'ka email personal, mbetet fallback normal te gjenerikët
// (info@/office@ etj.) — kështu u kërkua eksplicit, ndryshe nga "strict
// mode" (që i refuzon plotësisht gjenerikët).
const GENERIC_LOCAL_PARTS = new Set([
  'info', 'contact', 'contatti', 'office', 'admin', 'support', 'service',
  'sales', 'booking', 'mail', 'hello', 'general', 'reception', 'kontakt',
  'assistenza', 'commerciale', 'amministrazione', 'segreteria', 'clienti',
  'preventivi', 'preventivo', 'vendite', 'marketing', 'help', 'privacy',
  'noreply', 'no-reply', 'webmaster', 'team', 'staff',
])

export function isPersonalStyleEmail(address: string): boolean {
  const local = address.split('@')[0]?.toLowerCase()
  if (!local) return false
  if (GENERIC_LOCAL_PARTS.has(local)) return false
  // "emer.mbiemer" ose "emer.mbiemer.titull" (p.sh. andrea.rossi.ing@)
  return /^[a-z]{2,}\.[a-z]{2,}(\.[a-z]{2,})?$/.test(local)
}

// VALIDIM I RREPTË TELEFONI — port i drejtpërdrejtë i logjikës së
// Luminedent (isValidPhoneNumber), përgjithësuar për numra ndërkombëtarë
// (jo vetëm Itali, sepse Voxforum kërkon në shumë vende). Rregulla e vjetër
// (regex i thjeshtë 8-15 shifra) kapte gabimisht kode postare, vite, ID
// të rastësishme nga teksti i faqes — kjo është arsyeja pse kishe parë
// "leads" pa telefon real ose me numra të pavlefshëm.
export function isValidPhoneMatch(rawMatch: string): boolean {
  const digitsOnly = rawMatch.replace(/\D/g, '')

  // Numrat ndërkombëtarë realë kanë zakonisht 9-15 shifra (me kod vendi).
  // <9 -> shpesh kod postar (5) ose pjesë adrese; >15 -> s'është telefon.
  if (digitsOnly.length < 9 || digitsOnly.length > 15) return false

  // Refuzo nëse ËSHTË saktësisht një vit (4 shifra brenda) i "veshur" me
  // karaktere jo-numerike marrë gabimisht si telefon.
  if (/^(19|20)\d{2}$/.test(digitsOnly)) return false

  // Refuzo sekuenca krejt monotone (0000000000, 1111111111) — gati
  // gjithmonë placeholder/gabim ekstraktimi, jo numër real.
  if (/^(\d)\1+$/.test(digitsOnly)) return false

  // Kërko sinjal formatimi të qëllimshëm si numër telefoni: fillon me "+",
  // OSE ka të paktën një ndarës (hapësirë/vizë/kllapa/pikë) — numrat realë
  // pothuajse gjithmonë formatohen kështu në website-t e bizneseve;
  // sekuenca numrash pa ndarës në tekst të rrjedhshëm zakonisht janë ID/kode.
  const hasFormatting = /[\s\-().]/.test(rawMatch.trim()) || rawMatch.trim().startsWith('+')
  if (!hasFormatting) return false

  return true
}

// EKSTRAKTIM EMRI KOMPANIE — port i drejtpërdrejtë i extractBusinessName/
// cleanBusinessName/isValidBusinessName nga Luminedent. Voxforum më parë
// përdorte titullin e PAPËRPUNUAR nga SerpApi si emër kompanie (shpesh
// "junk": menu navigimi, data, "Home | Firma"). Këtu nxjerrim emrin nga
// VETË website-i i kompanisë, me të njëjtën strategji shumë-nivelëshe.
const BUSINESS_NAME_JUNK_PATTERNS: RegExp[] = [
  /^(Home|Homepage|Welcome|Willkommen|Benvenuto|Contact|Contact Us|Kontakt|About|About Us|Über uns)\s*[-–|:•]\s*/i,
  /\s*[-–|:•]\s*(Home|Homepage|Welcome|Willkommen|Benvenuto|Contact|Contact Us|Kontakt|About|About Us|Über uns).*$/i,
  /\s*[-–|]\s*\d{4}$/, // vit në fund
  /\s*[-–|]\s*\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/, // datë në fund
  /\s*\d{1,2}:\d{2}(:\d{2})?(\s*(AM|PM))?$/i, // orë
  /\s*[-–|]\s*(Official Site|Offizielle Website|Sito Ufficiale|Website).*$/i,
]

function cleanBusinessName(raw: string): string {
  let name = raw
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&[a-z]+;/gi, '')
    .trim()

  for (const pattern of BUSINESS_NAME_JUNK_PATTERNS) name = name.replace(pattern, '')

  name = name.replace(/[\s\-–|:•]+$/, '').replace(/^[\s\-–|:•]+/, '').trim()
  if (name.length > 60) name = name.slice(0, 57) + '...'
  return name
}

function isValidBusinessName(name: string): boolean {
  if (!name || name.length < 2 || name.length > 150) return false
  if (/^\d+$/.test(name)) return false // vetëm numra
  if (/\d{1,2}:\d{2}/.test(name)) return false // orë
  if (/@/.test(name) || /https?:\/\//i.test(name)) return false // email/URL
  const junkWords = new Set(['home', 'homepage', 'welcome', 'willkommen', 'contact', 'contact us', 'kontakt', 'about', 'about us', 'page not found', '404', 'error', 'loading', 'untitled'])
  if (junkWords.has(name.toLowerCase())) return false
  return true
}

export function extractBusinessName(homepageHtml: string | null, fallbackName: string): string {
  if (!homepageHtml) {
    const cleaned = cleanBusinessName(fallbackName)
    return isValidBusinessName(cleaned) ? cleaned : fallbackName
  }

  const ogSiteName = homepageHtml.match(/<meta\s+property=["']og:site_name["']\s+content=["']([^"']+)["']/i)
  if (ogSiteName?.[1]) {
    const cleaned = cleanBusinessName(ogSiteName[1])
    if (isValidBusinessName(cleaned)) return cleaned
  }

  const ogTitle = homepageHtml.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i)
  if (ogTitle?.[1]) {
    const cleaned = cleanBusinessName(ogTitle[1])
    if (isValidBusinessName(cleaned)) return cleaned
  }

  const titleTag = homepageHtml.match(/<title[^>]*>([^<]+)<\/title>/i)
  if (titleTag?.[1]) {
    const cleaned = cleanBusinessName(titleTag[1])
    if (isValidBusinessName(cleaned)) return cleaned
  }

  const h1 = homepageHtml.match(/<h1[^>]*>([^<]+)<\/h1>/i)
  if (h1?.[1]) {
    const cleaned = cleanBusinessName(h1[1])
    if (isValidBusinessName(cleaned)) return cleaned
  }

  // Fallback: titulli origjinal nga SerpApi, i pastruar (të paktën heqim junk-un e njohur)
  const cleanedFallback = cleanBusinessName(fallbackName)
  return isValidBusinessName(cleanedFallback) ? cleanedFallback : fallbackName
}

const CONTACT_LINK_HINTS = /contact|kontakt|impressum|about|über|uber|rreth[-\s]?ne|imprint/i

// Cache robots.txt për thirrje (module-scope -> jeton brenda 1 ekzekutimi
// serverless). Më parë çdo shteg (deri 6-9/kompani) rimerrte robots.txt nga
// e para -> shumë kërkesa të kota, kontribuoi te FUNCTION_INVOCATION_TIMEOUT.
const robotsCache = new Map<string, string[]>()

async function getDisallowedPaths(website: string): Promise<string[]> {
  if (robotsCache.has(website)) return robotsCache.get(website)!
  let disallowed: string[] = []
  try {
    const robotsRes = await fetch(`https://${website}/robots.txt`, {
      signal: AbortSignal.timeout(4000),
    })
    if (robotsRes.ok) {
      const robotsTxt = await robotsRes.text()
      disallowed = robotsTxt
        .split('\n')
        .filter((l) => l.trim().toLowerCase().startsWith('disallow:'))
        .map((l) => l.split(':')[1]?.trim())
        .filter((d): d is string => !!d)
    }
  } catch {
    // s'lexohet dot -> trajtohet si "lejohet", vazhdojmë me kujdes normal
  }
  robotsCache.set(website, disallowed)
  return disallowed
}

async function isAllowedByRobots(website: string, path: string): Promise<boolean> {
  const disallowed = await getDisallowedPaths(website)
  return !disallowed.some((d) => path.startsWith(d))
}

// Zbulim faqesh "anti-bot"/interstitial (Cloudflare "Checking your
// browser", "Just a moment...", "Attention Required" etj.) — pa këtë,
// scraping-u i merr këto si përmbajtje reale të kompanisë (rasti konkret i
// vërejtur: "Checking your browser" u përdor si "emër kompanie"). Kur
// zbulohet, e trajtojmë si faqe e paarritshme — as emër, as tekst, as
// kontakt s'nxirret prej saj, kalojmë tek shtegu tjetër.
const BOT_CHALLENGE_SIGNATURES = [
  /checking your browser/i, /just a moment/i, /attention required/i,
  /enable javascript and cookies to continue/i, /verify you are human/i,
  /cf-browser-verification/i, /ddos protection by cloudflare/i,
  /please wait while we verify/i, /ray id:/i, /access denied/i,
]

function isBotChallengePage(html: string): boolean {
  const sample = html.slice(0, 3000) // mjafton fillimi — këto faqe janë të shkurtra dhe të thjeshta
  return BOT_CHALLENGE_SIGNATURES.some((p) => p.test(sample))
}

async function fetchPath(website: string, path: string): Promise<string | null> {
  const allowed = await isAllowedByRobots(website, path)
  if (!allowed) return null
  try {
    const res = await fetch(`https://${website}${path}`, {
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'VoxForumLeadsAgent/1.0 (+contact-lookup)' },
    })
    if (!res.ok) return null
    const html = await res.text()
    if (isBotChallengePage(html)) return null // trajtohet si "s'u arrit fare"
    return html
  } catch {
    return null
  }
}

// Zbulim dinamik: nga HTML e faqes kryesore, gjej linqe që me gjasë çojnë
// te një faqe kontakti/impressum, edhe kur emri i shtegut s'është ndër
// hamendësimet standarde.
function discoverContactPaths(homepageHtml: string): string[] {
  const found = new Set<string>()
  const anchorRegex = /<a\s+[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi
  let match: RegExpExecArray | null
  while ((match = anchorRegex.exec(homepageHtml)) !== null) {
    const href = match[1]
    const linkText = stripHtml(match[2])
    if (!CONTACT_LINK_HINTS.test(href) && !CONTACT_LINK_HINTS.test(linkText)) continue
    if (/^https?:\/\//i.test(href)) continue // linqe të jashtme -> anashkalo, s'kërkojmë jashtë domain-it
    const path = href.startsWith('/') ? href : `/${href}`
    found.add(path.split('?')[0].split('#')[0])
    if (found.size >= 4) break // s'e teprojmë — sjellje e ëmbël, jo crawl agresiv
  }
  return Array.from(found)
}

function extractRawContacts(html: string): { emails: string[]; phones: string[] } {
  const emails = new Set<string>()
  const phones = new Set<string>()

  // mailto: / tel: -> burimi më i besueshëm, vetë kompania e ka shënuar klikueshëm
  for (const m of html.matchAll(/href=["']mailto:([^"'?]+)/gi)) emails.add(m[1].trim().toLowerCase())
  for (const m of html.matchAll(/href=["']tel:([^"']+)/gi)) phones.add(m[1].trim())

  // fallback: email/telefon si tekst i thjeshtë (jo domosdoshmërisht klikueshëm)
  const plainText = stripHtml(html)
  for (const m of plainText.matchAll(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)) {
    const addr = m[0].toLowerCase()
    if (/\.(png|jpg|jpeg|gif|svg|webp)$/i.test(addr)) continue // false-positive tipik (emri i skedarit)
    emails.add(addr)
  }
  for (const m of plainText.matchAll(/(\+?\d[\d\s().-]{7,}\d)/g)) {
    if (isValidPhoneMatch(m[0])) phones.add(m[0].trim())
  }

  return { emails: Array.from(emails), phones: Array.from(phones) }
}

export async function fetchContactPageText(website: string, fallbackName: string = ''): Promise<ScrapedContactPage> {
  const MAX_COMBINED_LENGTH = 9000 // kufi total teksti, jo për faqe — i arsyeshëm për Groq

  const homepageHtml = await fetchPath(website, '/')
  const dynamicPaths = homepageHtml ? discoverContactPaths(homepageHtml) : []
  const businessName = extractBusinessName(homepageHtml, fallbackName)

  // Radha e prioritetit: faqet me gjasë më të lartë kontakti para faqes kryesore.
  // /impressum e para — e detyrueshme ligjërisht në Gjermani, burimi më i sigurt.
  const staticPaths = ['/impressum', '/contact', '/kontakt', '/about', '/rreth-nesh']
  const allPaths = Array.from(new Set([...staticPaths, ...dynamicPaths, '/']))

  const collectedText: string[] = []
  let combinedLength = 0
  const allEmails = new Set<string>()
  const allPhones = new Set<string>()

  if (homepageHtml) {
    const raw = extractRawContacts(homepageHtml)
    raw.emails.forEach((e) => allEmails.add(e))
    raw.phones.forEach((p) => allPhones.add(p))
    const text = stripHtml(homepageHtml)
    if (text.length > 30) {
      collectedText.push(text)
      combinedLength += text.length
    }
  }

  for (const path of allPaths) {
    if (path === '/') continue // tashmë e marrë sipër
    if (combinedLength >= MAX_COMBINED_LENGTH && allEmails.size > 0) break

    const html = await fetchPath(website, path)
    if (html) {
      const raw = extractRawContacts(html)
      raw.emails.forEach((e) => allEmails.add(e))
      raw.phones.forEach((p) => allPhones.add(p))

      if (combinedLength < MAX_COMBINED_LENGTH) {
        const text = stripHtml(html)
        if (text.length > 30) {
          collectedText.push(text)
          combinedLength += text.length
        }
      }
    }

    // Pauzë e shkurtër mes kërkesash — sjellje "avash avash", jo agresive.
    await new Promise((r) => setTimeout(r, 400))
  }

  return {
    text: collectedText.length > 0 ? collectedText.join('\n---\n').slice(0, MAX_COMBINED_LENGTH) : null,
    rawEmails: Array.from(allEmails),
    rawPhones: Array.from(allPhones),
    businessName,
  }
}

// SNAPSHOT I LEHTË — vetëm 1 kërkesë (faqja kryesore). Përdoret PARA
// kualifikimit me AI: vendosim nëse kompania ia vlen ndërsa kostoja është
// 1 HTTP, dhe vetëm për ato që kalojnë bëjmë skanimin e plotë të kontaktit
// (fetchContactPageText: 5-8 kërkesa + pauza). Kjo e bën gjetjen shumë më të
// shpejtë dhe më të lirë se sa skanimi i plotë i çdo kandidati.
export interface HomepageSnapshot {
  reachable: boolean
  title: string
  description: string
  text: string // pastruar, maks ~1200 karaktere, pa menynë e navigimit kur është e mundur
}

function metaContent(html: string, name: string): string {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i')
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, 'i')
  return (html.match(re)?.[1] || html.match(re2)?.[1] || '').trim()
}

export async function fetchHomepageSnapshot(website: string): Promise<HomepageSnapshot> {
  const html = await fetchPath(website, '/')
  if (!html) return { reachable: false, title: '', description: '', text: '' }

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim().slice(0, 160)
  const description = (metaContent(html, 'description') || metaContent(html, 'og:description')).slice(0, 300)

  // Hiq blloqet e navigimit/footer që mbushin fillimin e tekstit me "Home About News Blog".
  const body = html
    .replace(/<(nav|header|footer|aside)[\s\S]*?<\/\1>/gi, ' ')
  const headings = Array.from(body.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi))
    .map((m) => stripHtml(m[1]))
    .filter((t) => t.length > 3 && t.length < 140)
    .slice(0, 8)
    .join(' · ')
  const paragraphs = Array.from(body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
    .map((m) => stripHtml(m[1]))
    .filter((t) => t.length > 40)
    .slice(0, 5)
    .join(' ')

  const text = `${headings}\n${paragraphs}`.trim().slice(0, 1200)
  return { reachable: true, title, description, text }
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
