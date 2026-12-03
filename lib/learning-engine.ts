import { prisma } from './prisma'
import { discoverNewIndustries } from './groq'

// Sa ndikon secili outcome te "score"-i i industrisë. Jo simetrike me
// qëllim: "converted" duhet të peshojë SHUMË më shumë se "relevant" (siç u
// kërkua — "vetëm lead si ai që u konvertua"), dhe "not_relevant" duhet të
// ndëshkojë më fort se sa shpërblen "relevant", që agjenti të MOS vazhdojë
// të "provojë" industri që tashmë u thanë qartazi "jo relevante".
const SCORE_DELTA: Record<string, number> = {
  converted: 5,
  relevant: 2,
  no_response: -1,
  not_relevant: -3,
}

// MËSIMI NGA FEEDBACK-U — thelbi i kërkesës: agjenti NDRYSHON sjelljen
// sipas asaj çka participant-i i thotë për një lead specifik, jo thjesht e
// regjistron feedback-un si numër statistikash. E gjithë logjika është
// pikë-sistem/rregulla (0 Groq, konsistente me pjesën tjetër të motorëve).
export async function recordIndustryFeedback(participantId: string, industry: string, outcome: string) {
  const delta = SCORE_DELTA[outcome]
  if (delta === undefined) return // outcome i panjohur -> s'prekim asgjë

  await prisma.industryFeedbackScore.upsert({
    where: { participantId_industry: { participantId, industry } },
    create: { participantId, industry, score: delta },
    update: { score: { increment: delta } },
  })
}

// PRAGJET E SJELLJES — zbatohen te daily-leads/route.ts kur ndërtohet
// lista e industrive për t'u kërkuar SOT:
//  • score <= PRUNE_THRESHOLD  -> industria HIQET plotësisht nga kërkimi i
//    sotshëm (agjenti "mësoi" që s'ja vlen — tipikisht 2x "not_relevant").
//  • score >= BOOST_THRESHOLD  -> industria kërkohet ME THELLËSI MË TË
//    MADHE (më shumë kandidatë/kompani provohen), sepse ka dhënë rezultate
//    të mira (tipikisht 1x "converted" ose 2x "relevant").
//  • çdo gjë tjetër -> sjellje normale, thjesht renditur sipas score-it
//    (industri më të mira kërkohen PARA atyre pa histori/mesatare).
export const PRUNE_THRESHOLD = -4
export const BOOST_THRESHOLD = 4
// Nëse "rezerva" e industrive TË VLEFSHME (jo të "mësuara" si dobëta) bie
// nën këtë numër, sistemi kërkon VETË industri të reja (shih
// topUpIndustriesIfNeeded më poshtë) — kjo është zgjidhja e vërtetë e
// "sdua te thom no industry valid nese klikon not relevant": jo vetëm
// mbrojtje fallback, por RIMBUSHJE aktive me kategori TË REJA.
const MIN_VIABLE_INDUSTRIES = 3

export interface RankedIndustry {
  industry: string
  score: number
  boosted: boolean
}

interface RankResult {
  viable: RankedIndustry[]      // industri që KALOJNË pragun (score > PRUNE_THRESHOLD)
  prunedIndustries: string[]    // industri të "mësuara" si dobëta (score <= PRUNE_THRESHOLD)
}

function rankRaw(targetIndustries: string[], scoreMap: Map<string, number>): RankResult {
  const withScores = targetIndustries
    .map((industry) => ({ industry, score: scoreMap.get(industry) ?? 0 }))
    .sort((a, b) => b.score - a.score) // më të mirat PARA

  const viable = withScores
    .filter((r) => r.score > PRUNE_THRESHOLD)
    .map((r) => ({ ...r, boosted: r.score >= BOOST_THRESHOLD }))
  const prunedIndustries = withScores.filter((r) => r.score <= PRUNE_THRESHOLD).map((r) => r.industry)

  return { viable, prunedIndustries }
}

// FUNKSIONI KRYESOR i thirrur nga daily-leads/route.ts — bën GJITHÇKA:
// rendit sipas feedback-ut, DHE (nëse nevojitet) rimbush me industri të
// reja nga Groq (thirrje E RRALLË, e nxitur nga ngjarje — jo për çdo
// kërkim ditor, shih shënimin te lib/groq.ts -> discoverNewIndustries).
// Ndryshon edhe VETË profilin e participant-it në bazë (targetIndustries),
// jo thjesht kthen një listë të përkohshme — kështu industritë e reja
// mbeten pjesë e përhershme e profilit, jo të harruara të nesërmen.
export async function getSearchableIndustries(
  participantId: string,
  serviceSummary: string,
  targetIndustries: string[]
): Promise<RankedIndustry[]> {
  if (targetIndustries.length === 0) return []

  // Tipe EKSPLICITE (jo të nxjerra nga klienti Prisma) — kështu kodi
  // kompajlon njësoj me ose pa klient të gjeneruar (p.sh. mjedise pa akses
  // në binarët e Prisma), pa u mbështetur te inferenca.
  const scores: { industry: string; score: number }[] = await prisma.industryFeedbackScore.findMany({
    where: { participantId, industry: { in: targetIndustries } },
  })
  const scoreMap = new Map<string, number>(
    scores.map((s): [string, number] => [s.industry, s.score])
  )

  let { viable } = rankRaw(targetIndustries, scoreMap)

  if (viable.length < MIN_VIABLE_INDUSTRIES) {
    try {
      // Kërkojmë Groq për 3-4 kategori TË REJA, duke përjashtuar GJITHÇKA
      // që tashmë ekziston (edhe të prunuara edhe ende-të-vlefshme, mos
      // përsërit asgjë).
      const discovered = await discoverNewIndustries(serviceSummary, targetIndustries)

      if (discovered.length > 0) {
        const updatedIndustryList = [...targetIndustries, ...discovered]

        await prisma.serviceProfile.update({
          where: { participantId },
          data: { targetIndustries: updatedIndustryList },
        })

        // Industritë e reja s'kanë histori ende (score 0) -> hyjnë normalisht.
        viable = rankRaw(updatedIndustryList, scoreMap).viable
      }
    } catch {
      // Nëse Groq dështon (rate-limit, etj) — s'e ndalim kërkimin e sotëm
      // për këtë, thjesht vazhdojmë me çka kishim.
    }
  }

  // MBROJTJE E FUNDIT: nëse ende s'ka asnjë industri të vlefshme (as
  // rimbushja s'gjeti gjë të re, rast shumë i rrallë) — kthehemi te lista e
  // plotë e paprerë, që kërkimi TË MOS NDALOJË KURRË krejtësisht.
  if (viable.length === 0) {
    return targetIndustries.map((industry) => ({
      industry, score: scoreMap.get(industry) ?? 0, boosted: false,
    }))
  }

  return viable
}
