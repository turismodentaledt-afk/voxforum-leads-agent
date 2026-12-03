import { prisma } from './prisma'
import { searchCompaniesDetailed, SerpApiError, type CompanyResult } from './serpapi'
import { resolveLocation, type Locale } from './geo'
import { dict, fmt } from './i18n'
import { translateIndustries } from './groq'
import { fetchContactPageText, fetchHomepageSnapshot, isPersonalStyleEmail } from './contact-scraper'
import { isObviouslyNotACompany } from './groq'
import { mapWithConcurrency } from './concurrency'
import { getSearchableIndustries } from './learning-engine'
import { qualifyCandidates, QualifierUnavailableError, type CandidateForQualification } from './lead-qualifier'

// ============================================================================
// GJETËSI I ZGJUAR I LEAD-EVE PËR PJESËMARRËS
//
// Rrjedha (për çdo industri, nga më e mira te më e dobëta, deri sa mbushen
// leads ose shteron buxheti):
//
//   1. DISCOVERY      SerpApi google_local (kompani reale, me kategori)
//   2. FILTRA FALAS   emër/media • kategori = konkurrent • tashmë dërguar •
//                     tashmë vlerësuar (kujtesa CandidateEvaluation)
//   3. SNAPSHOT       1 HTTP te faqja kryesore (jo skanim i plotë)
//   4. KUALIFIKIM AI  1 thirrje Groq / 6 kandidatë, me dëshmi nga faqja
//   5. RENDITJE       vetëm score >= minScore, më i larti i pari
//   6. KONTAKT        skanim i plotë VETËM për fituesit, sipas rendit
//   7. KUJTESA        çdo verdikt ruhet -> nuk rivlerësohet nesër
//
// Rezultati: më pak lead, por çdo lead ka arsye të evidentuar dhe score.
// Nëse AI s'është i arritshëm NUK dërgojmë asgjë (më mirë 0 se lead të rastit).
// ============================================================================

export const MIN_SCORE = 65
const MAX_INDUSTRIES_PER_RUN = 5
const NEW_CANDIDATES_PER_INDUSTRY = 14
const SNAPSHOT_CONCURRENCY = 5
const CONTACT_CONCURRENCY = 3
const REJECTED_MEMORY_DAYS = 60       // kompani e refuzuar sepse s'ka fit -> mos e rishiko 60 ditë
const TRANSIENT_MEMORY_DAYS = 14      // "pa kontakt"/"e paarritshme" -> rishiko pas 14 ditësh

export interface FoundLead {
  id: string
  runId: string
  sourceType: 'PARTICIPANT_TRANSCRIPT'
  companyName: string
  website: string
  contactEmail: string | null
  contactPhone: string | null
  contactPersonName: string | null
  contactSource: string
  industryMatched: string
  reasonMatched: string
  confidence: number
  qualificationReason: string
}

export interface FindStats {
  discovered: number
  skippedKnown: number
  prefiltered: number
  unreachable: number
  aiEvaluated: number
  aiCalls: number
  lowFit: number
  competitors: number
  notBusiness: number
  noContact: number
  accepted: number
  industriesSearched: number
  searchErrors: number
}

export interface FindResult {
  leads: FoundLead[]
  stats: FindStats
  queries: string[]
  totalResults: number
  aiUnavailable: boolean
  error?: string
  // Gabim që NDALOI kërkimin (kuota/çelësi i SerpApi) — nuk është "s'ka rezultate".
  searchError?: { kind: string; message: string }
  notes: string[]               // paralajmërime të lexueshme (p.sh. qytet i panjohur)
  localTerms: Record<string, string> // industria (EN) -> termi i përdorur në gjuhën e vendit
  deadlineReached: boolean      // u ndal nga buxheti i kohës (jo nga përdoruesi)
}

interface FindArgs {
  runId: string
  participantId: string
  profile: {
    serviceSummary: string
    targetIndustries: string[]
    location: string
    locationRadiusKm?: number
    countryCode?: string | null
    city?: string | null
    idealCustomer?: string | null
    avoidTypes?: string[]
    industriesLocal?: any
  }
  locale: Locale                 // gjuha e klientit = gjuha e tekstit të gjeneruar (arsyet, email-et)
  maxLeads: number
  minScore?: number
  deadline?: number              // timestamp (ms) pas të cilit ndalojmë me qetësi (buxheti i funksionit)
  shouldStop: () => Promise<boolean>
}

type Verdict = 'accepted' | 'low_fit' | 'competitor' | 'not_a_business' | 'no_contact' | 'unreachable'

function pickBestContact(emails: { address: string; role: string }[]) {
  return (
    emails.find((e) => isPersonalStyleEmail(e.address)) ||
    emails.find((e) => e.role === 'manager') ||
    emails.find((e) => e.role === 'admin') ||
    emails.find((e) => e.role === 'generic') ||
    null
  )
}

// Kategoria e Google Maps përputhet me një tip që NUK është klient?
function matchesAvoidType(category: string | undefined, avoidTypes: string[]): string | null {
  if (!category) return null
  const cat = category.toLowerCase()
  for (const t of avoidTypes) {
    const tl = t.toLowerCase().trim()
    if (tl.length < 4) continue
    // Krahasim me rrënjë: "accounting firms" -> "accounting"
    const stem = tl.split(/\s+/)[0]
    if (cat.includes(tl) || (stem.length >= 5 && cat.includes(stem))) return t
  }
  return null
}

export async function findLeadsForParticipant(args: FindArgs): Promise<FindResult> {
  const { runId, participantId, profile, maxLeads, shouldStop } = args
  const minScore = args.minScore ?? MIN_SCORE
  const avoidTypes = profile.avoidTypes || []

  const stats: FindStats = {
    discovered: 0, skippedKnown: 0, prefiltered: 0, unreachable: 0, aiEvaluated: 0, aiCalls: 0,
    lowFit: 0, competitors: 0, notBusiness: 0, noContact: 0, accepted: 0, industriesSearched: 0, searchErrors: 0,
  }
  const notes: string[] = []
  let searchError: { kind: string; message: string } | undefined
  let deadlineReached = false
  const loc = resolveLocation(profile)
  const d = dict(args.locale)
  const queries: string[] = []
  let totalResults = 0
  const leads: FoundLead[] = []
  const evaluationsToSave: { website: string; companyName: string; score: number; verdict: Verdict; reason: string | null }[] = []

  // Kujtesa: çfarë është dërguar dhe çfarë është vlerësuar tashmë.
  const [sent, evaluated] = await Promise.all([
    prisma.lead.findMany({ where: { participantId }, select: { website: true } }),
    prisma.candidateEvaluation.findMany({ where: { participantId }, select: { website: true, verdict: true, createdAt: true } }),
  ])
  const knownWebsites = new Set<string>(sent.map((l: { website: string }) => l.website))
  const now = Date.now()
  for (const e of evaluated as { website: string; verdict: string; createdAt: Date }[]) {
    const ageDays = (now - e.createdAt.getTime()) / 86_400_000
    const transient = e.verdict === 'no_contact' || e.verdict === 'unreachable'
    const window = transient ? TRANSIENT_MEMORY_DAYS : REJECTED_MEMORY_DAYS
    if (ageDays < window) knownWebsites.add(e.website)
  }

  const ranked = await getSearchableIndustries(participantId, profile.serviceSummary, profile.targetIndustries)

  // Industritë në gjuhën e vendit (cache te profili) — "ristoranti" kthen rezultate më të mira te Google Italia se "restaurants".
  const localTerms = await getLocalTerms(participantId, profile, loc.locale)
  const stopNow = async () => {
    if (args.deadline && Date.now() > args.deadline) { deadlineReached = true; return true }
    return shouldStop()
  }

  let aiUnavailable = false
  let error: string | undefined

  for (const { industry } of ranked.slice(0, MAX_INDUSTRIES_PER_RUN)) {
    if (leads.length >= maxLeads) break
    if (await stopNow()) break

    // ---------- 1) DISCOVERY ----------
    const term = localTerms[industry] || industry
    const query = `${term} ${loc.searchName}`
    queries.push(query)
    stats.industriesSearched++
    const searchStartedAt = Date.now()
    let companies: CompanyResult[] = []
    try {
      const found = await searchCompaniesDetailed(term, loc, Array.from(knownWebsites))
      companies = found.results
      for (const n of found.notes) if (!notes.includes(n)) notes.push(n)
      totalResults += companies.length
      await prisma.searchLog.create({
        data: {
          runId, sourceType: 'PARTICIPANT_TRANSCRIPT', participantId, query,
          purpose: 'participant_trial_lead_generation', resultsCount: companies.length,
          durationMs: Date.now() - searchStartedAt, status: 'ok',
        },
      })
    } catch (err: any) {
      await prisma.searchLog.create({
        data: {
          runId, sourceType: 'PARTICIPANT_TRANSCRIPT', participantId, query,
          purpose: 'participant_trial_lead_generation', durationMs: Date.now() - searchStartedAt,
          status: 'error', error: String(err?.message || err),
        },
      })
      stats.searchErrors++
      // Kuota e mbaruar ose çelës i gabuar: s'ka kuptim të provojmë industritë e tjera (djeg kohë, s'japin asgjë).
      if (err instanceof SerpApiError && (err.kind === 'quota' || err.kind === 'auth')) {
        searchError = { kind: err.kind, message: err.message }
        break
      }
      continue
    }

    // ---------- 2) FILTRA FALAS ----------
    stats.discovered += companies.length
    const pool: CompanyResult[] = []
    for (const c of companies) {
      if (knownWebsites.has(c.website)) { stats.skippedKnown++; continue }
      if (isObviouslyNotACompany(c.name)) {
        stats.prefiltered++; stats.notBusiness++
        evaluationsToSave.push({ website: c.website, companyName: c.name, score: 0, verdict: 'not_a_business', reason: 'Name looks like media/association/directory' })
        knownWebsites.add(c.website)
        continue
      }
      const avoided = matchesAvoidType(c.category, avoidTypes)
      if (avoided) {
        stats.prefiltered++; stats.competitors++
        evaluationsToSave.push({ website: c.website, companyName: c.name, score: 0, verdict: 'competitor', reason: `Category "${c.category}" matches excluded type "${avoided}"` })
        knownWebsites.add(c.website)
        continue
      }
      pool.push(c)
      if (pool.length >= NEW_CANDIDATES_PER_INDUSTRY) break
    }
    if (pool.length === 0) continue
    if (await stopNow()) break

    // ---------- 3) SNAPSHOT I LEHTË ----------
    const snapshots = await mapWithConcurrency(pool, SNAPSHOT_CONCURRENCY, async (c) => ({
      c, snap: await fetchHomepageSnapshot(c.website),
    }))

    const forAi: CandidateForQualification[] = []
    const candidateByWebsite = new Map<string, CompanyResult>()
    for (const { c, snap } of snapshots) {
      // Faqe e paarritshme dhe pa telefon nga Google -> s'ka rrugë kontakti realisht.
      if (!snap.reachable && !c.phone) {
        stats.unreachable++
        evaluationsToSave.push({ website: c.website, companyName: c.name, score: 0, verdict: 'unreachable', reason: 'Website unreachable and no phone from search' })
        knownWebsites.add(c.website)
        continue
      }
      candidateByWebsite.set(c.website, c)
      forAi.push({
        id: c.website, name: c.name, website: c.website, category: c.category, address: c.address,
        title: snap.title, description: snap.description, text: snap.text,
      })
    }
    if (forAi.length === 0) continue

    // ---------- 4) KUALIFIKIM AI ----------
    let qualified
    try {
      qualified = await qualifyCandidates(
        { serviceSummary: profile.serviceSummary, idealCustomer: profile.idealCustomer, avoidTypes, industry: term, language: d.langName },
        forAi
      )
    } catch (err: any) {
      if (err instanceof QualifierUnavailableError) {
        aiUnavailable = true
        error = `AI qualification unavailable (${err.message}) — no leads sent to avoid low-quality results`
        break
      }
      throw err
    }
    stats.aiCalls += qualified.aiCalls
    stats.aiEvaluated += qualified.results.length

    // ---------- 5) RENDITJE ----------
    const good = []
    for (const r of qualified.results) {
      const c = candidateByWebsite.get(r.id)!
      knownWebsites.add(c.website)
      if (r.isCompetitor) {
        stats.competitors++
        evaluationsToSave.push({ website: c.website, companyName: c.name, score: r.score, verdict: 'competitor', reason: r.need || 'Offers the same service' })
      } else if (!r.isRealBusiness) {
        stats.notBusiness++
        evaluationsToSave.push({ website: c.website, companyName: c.name, score: r.score, verdict: 'not_a_business', reason: r.need || 'Not an operating business' })
      } else if (r.score < minScore) {
        stats.lowFit++
        evaluationsToSave.push({ website: c.website, companyName: c.name, score: r.score, verdict: 'low_fit', reason: r.need || null })
      } else {
        good.push({ c, r })
      }
    }
    good.sort((a, b) => b.r.score - a.r.score)

    // ---------- 6) KONTAKT (vetëm fituesit, sipas rendit) ----------
    for (let i = 0; i < good.length && leads.length < maxLeads; i += CONTACT_CONCURRENCY) {
      if (await stopNow()) break
      const chunk = good.slice(i, i + CONTACT_CONCURRENCY)
      const scraped = await mapWithConcurrency(chunk, CONTACT_CONCURRENCY, async ({ c }) => fetchContactPageText(c.website, c.name))

      for (let k = 0; k < chunk.length; k++) {
        if (leads.length >= maxLeads) break
        const { c, r } = chunk[k]
        const s = scraped[k]
        const emails: { address: string; role: string }[] = s.rawEmails.map((address) => ({ address, role: 'generic' }))
        if (c.email && !emails.some((e) => e.address === c.email)) emails.push({ address: c.email, role: 'generic' })
        const phones = Array.from(new Set([...s.rawPhones, ...(c.phone ? [c.phone] : [])]))

        if (emails.length === 0 && phones.length === 0) {
          stats.noContact++
          evaluationsToSave.push({ website: c.website, companyName: c.name, score: r.score, verdict: 'no_contact', reason: 'Qualified but no email/phone found' })
          continue
        }

        const best = pickBestContact(emails)
        stats.accepted++
        evaluationsToSave.push({ website: c.website, companyName: c.name, score: r.score, verdict: 'accepted', reason: r.need || null })
        leads.push({
          id: crypto.randomUUID(),
          runId,
          sourceType: 'PARTICIPANT_TRANSCRIPT',
          companyName: s.businessName || c.name,
          website: c.website,
          contactEmail: best?.address ?? null,
          contactPhone: phones[0] ?? null,
          contactPersonName: null,
          contactSource: best?.role ?? 'form_only',
          industryMatched: industry,
          reasonMatched: r.angle || r.need || fmt(d.outreach.draftDefaultReason, { industry: term }),
          confidence: r.score,
          qualificationReason: r.need,
        })
      }
    }
  }

  // ---------- 7) KUJTESA ----------
  await Promise.all(
    evaluationsToSave.map((e) =>
      prisma.candidateEvaluation.upsert({
        where: { participantId_website: { participantId, website: e.website } },
        create: { participantId, ...e },
        update: { companyName: e.companyName, score: e.score, verdict: e.verdict, reason: e.reason, createdAt: new Date() },
      }).catch(() => null)
    )
  )

  leads.sort((a, b) => b.confidence - a.confidence)
  return { leads, stats, queries, totalResults, aiUnavailable, error, searchError, notes, localTerms, deadlineReached }
}


// Merr (ose krijon dhe ruan) përkthimin e industrive në gjuhën e vendit. Dështimi i AI nuk e ndal kërkimin: përdoret anglishtja.
async function getLocalTerms(participantId: string, profile: { targetIndustries: string[]; industriesLocal?: any }, locale: Locale): Promise<Record<string, string>> {
  if (locale === 'en') return {}
  const cached = profile.industriesLocal
  if (cached && cached.locale === locale && cached.terms && profile.targetIndustries.every((i) => typeof cached.terms[i] === 'string')) {
    return cached.terms as Record<string, string>
  }
  try {
    const terms = await translateIndustries(profile.targetIndustries, dict(locale).langName)
    await prisma.serviceProfile.update({ where: { participantId }, data: { industriesLocal: { locale, terms } } }).catch(() => null)
    return terms
  } catch {
    return (cached?.terms as Record<string, string>) || {}
  }
}
