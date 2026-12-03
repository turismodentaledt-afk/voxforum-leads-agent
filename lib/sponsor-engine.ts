import { prisma } from './prisma'
import { rawSearch, type CompanyResult } from './serpapi'
import { fetchContactPageText, isPersonalStyleEmail } from './contact-scraper'
import { isObviouslyNotACompany } from './groq'
import { signLeadToken } from './auth-token'
import { mapWithConcurrency } from './concurrency'
import { sendSponsorLeadsEmail } from './resend'
import { getAgentSettings, canSearch } from './agent-settings'
import { delivered } from './mailer'

const MAX_QUERIES_PER_RUN = 6 // kufi i qëllimshëm — mbron nga shpenzim i pakontrolluar SerpApi/LLM
const MAX_CANDIDATES_TO_PROCESS = 25 // provo pothuajse GJITHÇKA që SerpApi gjeti, jo vetëm top 15
const CONCURRENCY = 4 // rritur nga 2 -> 4, që kandidatë më të shumtë të mos e zgjasin tepër kohën

// SPONSOR LEAD ENGINE — pikërisht siç u kërkua:
// Sponsor -> Service/Description -> Search Strategy -> SerpApi -> AI Qualification -> Lead
// I PAVARUR nga diskutimet e VoxForum, transkriptet, apo deklaratat e
// pjesëmarrësve — asnjë prej tyre s'preket apo lexohet këtu.
export async function runSponsorLeadGeneration(sponsorId: string) {
  const sponsor = await prisma.sponsorAccount.findUnique({ where: { id: sponsorId } })
  if (!sponsor) return

  // Kill switch specifik për sponsorin (jo global — ai kontrollohet te
  // cron-i, para se ky funksion të thirret fare).
  if (!sponsor.active || !sponsor.agentEnabled || !sponsor.hasLeadsIncluded) return
  if (!sponsor.description) return // s'ka "service" për të kërkuar ende
  const sponsorDescription: string = sponsor.description // TS s'e ruan narrowing-un brenda closure-ve më poshtë

  const settings = await getAgentSettings()

  const run = await prisma.agentRun.create({
    data: { sourceType: 'SPONSOR_DAILY', sponsorId: sponsor.id, status: 'RUNNING' },
  })

  const startedAt = Date.now()

  try {
    // EMERGENCY: stopAllSearch — run-i krijohet (për gjurmueshmëri që
    // "tentoi" të xhironte), por s'kërkon fare në internet.
    if (!canSearch(settings)) {
      await prisma.agentRun.update({
        where: { id: run.id },
        data: { status: 'COMPLETED', stats: { skipped: 'search_stopped' }, finishedAt: new Date(), durationMs: Date.now() - startedAt },
      })
      return
    }

    const queries = buildSearchQueries(sponsor)
    const alreadySent = await prisma.lead.findMany({
      where: { sponsorId: sponsor.id },
      select: { website: true },
    })
    const alreadySentWebsites = new Set(alreadySent.map((l: { website: string }) => l.website))

    let totalResults = 0
    const uniqueCandidates = new Map<string, CompanyResult>()

    // Rikthen true nëse dikush ka shtypur "Stop" te ky run specifik (dashboard)
    // OSE "Stop All Agents"/"Stop All Search" global — kontrollohet FRESKËT
    // te çdo checkpoint, jo vetëm 1 herë në fillim.
    async function shouldStop(): Promise<boolean> {
      const [freshRun, freshSettings] = await Promise.all([
        prisma.agentRun.findUnique({ where: { id: run.id }, select: { cancelRequested: true } }),
        getAgentSettings(),
      ])
      return !!freshRun?.cancelRequested || freshSettings.stopAllAgents || freshSettings.stopAllSearch
    }

    for (const { keyword, location } of queries) {
      if (await shouldStop()) {
        await prisma.agentRun.update({
          where: { id: run.id },
          data: {
            status: 'CANCELLED',
            searchQueries: queries.map((q) => (q.location ? `${q.keyword} ${q.location}` : q.keyword)),
            resultsCount: totalResults,
            uniqueCandidates: uniqueCandidates.size,
            finishedAt: new Date(),
            durationMs: Date.now() - startedAt,
          },
        })
        return
      }

      const query = location ? `${keyword} ${location}` : keyword // vetëm për log/lexueshmëri njerëzore
      const searchStartedAt = Date.now()
      try {
        const { results, resultsCount } = await rawSearch(keyword, location || undefined)
        totalResults += resultsCount

        await prisma.searchLog.create({
          data: {
            runId: run.id,
            sourceType: 'SPONSOR_DAILY',
            sponsorId: sponsor.id,
            query,
            purpose: 'sponsor_daily_lead_generation',
            resultsCount,
            durationMs: Date.now() - searchStartedAt,
            status: 'ok',
          },
        })

        for (const r of results) {
          if (!alreadySentWebsites.has(r.website) && !uniqueCandidates.has(r.website)) {
            uniqueCandidates.set(r.website, r)
          }
        }
      } catch (err: any) {
        await prisma.searchLog.create({
          data: {
            runId: run.id,
            sourceType: 'SPONSOR_DAILY',
            sponsorId: sponsor.id,
            query,
            purpose: 'sponsor_daily_lead_generation',
            durationMs: Date.now() - searchStartedAt,
            status: 'error',
            error: String(err?.message || err),
          },
        })
      }
    }

    // SerpApi = DISCOVERY. Këtu fillon UNDERSTANDING + QUALIFICATION (AI) —
    // asnjë lead s'krijohet vetëm sepse u shfaq në rezultatin e kërkimit.
    if (await shouldStop()) {
      await prisma.agentRun.update({
        where: { id: run.id },
        data: {
          status: 'CANCELLED',
          searchQueries: queries.map((q) => (q.location ? `${q.keyword} ${q.location}` : q.keyword)),
          resultsCount: totalResults,
          uniqueCandidates: uniqueCandidates.size,
          finishedAt: new Date(),
          durationMs: Date.now() - startedAt,
        },
      })
      return
    }

    const maxLeads = Math.min(sponsor.maxLeadsPerRun, sponsor.maxEmailsPerDay)
    const qualifiedLeads: any[] = []
    let rejectedCount = 0

    const candidatesToTry = Array.from(uniqueCandidates.values()).slice(0, MAX_CANDIDATES_TO_PROCESS)

    await mapWithConcurrency(candidatesToTry, CONCURRENCY, async (candidate) => {
      if (qualifiedLeads.length >= maxLeads) return

      // FILTËR I LIRË (0 tokenë, 0 HTTP, 0 AI) — refuzon menjëherë rastet e
      // qarta (media/shoqata/direktori) VETËM sipas emrit, PARA se të
      // vizitohet fare website-i. E VETMJA "kualifikim" tani, si te
      // Participant Engine — jo AI relevance-check.
      if (isObviouslyNotACompany(candidate.name)) {
        rejectedCount++
        return
      }

      // Fjalëkyçet e përjashtuara TË VETË SPONSORIT (rregull i tij i
      // qëllimshëm, jo AI) — kontroll i thjeshtë teksti, s'ka nevojë Groq.
      const nameLower = candidate.name.toLowerCase()
      if (sponsor.excludedKeywords.some((kw: string) => nameLower.includes(kw.toLowerCase()))) {
        rejectedCount++
        return
      }

      const scraped = await fetchContactPageText(candidate.website, candidate.name)

      // Kontakti: 100% regex/të dhëna direkte — 0 Groq. Bashkon kontaktin
      // e gjetur QË TE VETË KËRKIMIT (telefoni i Google Local, ose email/
      // telefon nga snippet organik) me atë të gjetur duke vizituar
      // website-in — si te Participant Engine.
      const mergedEmails: { address: string; role: string }[] = scraped.rawEmails.map((addr) => ({
        address: addr,
        role: 'generic',
      }))
      if (candidate.email && !mergedEmails.some((e) => e.address === candidate.email)) {
        mergedEmails.push({ address: candidate.email, role: 'generic' })
      }
      const mergedPhones = Array.from(new Set([...scraped.rawPhones, ...(candidate.phone ? [candidate.phone] : [])]))

      if (mergedEmails.length === 0 && mergedPhones.length === 0) {
        rejectedCount++
        return
      }

      if (qualifiedLeads.length >= maxLeads) return // dikush tjetër e mbushi ndërkohë

      // Prioriteti: email personal (emër.mbiemër@) para gjenerikut.
      const best = mergedEmails.find((e) => isPersonalStyleEmail(e.address)) || mergedEmails[0] || null

      qualifiedLeads.push({
        id: crypto.randomUUID(),
        sponsorId: sponsor.id,
        runId: run.id,
        sourceType: 'SPONSOR_DAILY' as const,
        companyName: scraped.businessName || candidate.name,
        website: candidate.website,
        contactEmail: best?.address ?? null,
        contactPhone: mergedPhones[0] ?? null,
        contactPersonName: null,
        contactSource: best?.role ?? 'form_only',
        industryMatched: sponsor.industry || sponsorDescription.slice(0, 60),
        reasonMatched: `Found via search for "${sponsor.industry || sponsorDescription.slice(0, 60)}"`,
        confidence: null,
        qualificationReason: null,
      })
    })

    if (qualifiedLeads.length > 0) {
      await prisma.lead.createMany({ data: qualifiedLeads })
    }

    // Porta e email-eve zbaton TEST/LIVE/emergjencën (lead-et ruhen gjithsesi).
    let emailsSent = 0
    if (qualifiedLeads.length > 0) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
      const emailData = await Promise.all(qualifiedLeads.map(async (l) => ({
        companyName: l.companyName,
        website: l.website,
        contactEmail: l.contactEmail,
        contactPhone: l.contactPhone,
        reasonMatched: l.reasonMatched,
        confidence: l.confidence,
        agentContactUrl: `${appUrl}/sponsor-agent-contact?t=${await signLeadToken(l.id)}`,
      })))
      const mail = await sendSponsorLeadsEmail(sponsor.contactEmail, sponsor.companyName, emailData)
      emailsSent = delivered(mail) ? 1 : 0
    }

    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: 'COMPLETED',
        searchQueries: queries.map((q) => (q.location ? `${q.keyword} ${q.location}` : q.keyword)),
        resultsCount: totalResults,
        uniqueCandidates: uniqueCandidates.size,
        qualifiedCount: qualifiedLeads.length,
        rejectedCount,
        emailsSent,
        finishedAt: new Date(),
        durationMs: Date.now() - startedAt,
      },
    })

    await prisma.sponsorAccount.update({ where: { id: sponsor.id }, data: { lastRunAt: new Date() } })
  } catch (err: any) {
    // Një sponsor që dështon s'duhet të ndalojë xhirimin e sponsorëve të
    // tjerë — gabimi ruhet te vetë AgentRun, jo hedhur lart pa kontroll.
    await prisma.agentRun.update({
      where: { id: run.id },
      data: { status: 'FAILED', error: String(err?.message || err), finishedAt: new Date(), durationMs: Date.now() - startedAt },
    })
  }
}

// "Search Strategy" — nga fjalëkyçet+industria+tregjet e sponsorit, jo nga
// asnjë transkript apo bisedë. Kufizuar (MAX_QUERIES_PER_RUN) për kosto të
// parashikueshme. location kthehet E NDARË nga keyword (jo ngjitur në një
// string) — e njëjta arsye si te Participant Engine: SerpApi e ka
// parametrin "location" të vetin, dhe location duhet zgjidhur/normalizuar
// veç (shih lib/serpapi.ts -> resolveLocation), ndryshe kërkimet
// mbarëkombëtare ("Germany" si vend i tërë, jo qytet) kthejnë 0 rezultate.
function buildSearchQueries(sponsor: { targetKeywords: string[]; countries: string[]; industry: string | null }): { keyword: string; location: string }[] {
  const keywords = sponsor.targetKeywords.length > 0 ? sponsor.targetKeywords : [sponsor.industry || ''].filter(Boolean)
  const countries = sponsor.countries.length > 0 ? sponsor.countries : ['']

  const queries: { keyword: string; location: string }[] = []
  for (const kw of keywords) {
    for (const country of countries) {
      if (queries.length >= MAX_QUERIES_PER_RUN) return queries
      queries.push({ keyword: kw, location: country })
    }
  }
  return queries
}
