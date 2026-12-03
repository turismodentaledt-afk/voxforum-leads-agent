import { groq, callGroqWithRetry } from './groq'

// ============================================================================
// KUALIFIKUES AI I LEAD-EVE — zgjidh problemin kryesor të vjetër: "gjej
// kompani që s'kanë asnjë interes". Më parë një kompani kalonte vetëm sepse
// kishte email/telefon. Tani çdo kandidat vlerësohet kundrejt shërbimit të
// pjesëmarrësit, me DËSHMI nga faqja e vetë kompanisë.
//
// Kosto e kontrolluar: 1 thirrje Groq për 6 kandidatë (jo 1 për kandidat),
// vetëm pasi filtrat falas dhe snapshot-i i lehtë kanë hequr pjesën më të madhe.
// ============================================================================

export interface SellerContext {
  serviceSummary: string
  idealCustomer?: string | null
  avoidTypes?: string[]
  industry: string // kategoria e kërkuar tani
  language: string // gjuha në të cilën shkruhen "need" dhe "angle" (gjuha e vendit të klientit)
}

export interface CandidateForQualification {
  id: string
  name: string
  website: string
  category?: string
  address?: string
  title?: string
  description?: string
  text?: string
}

export interface QualificationResult {
  id: string
  score: number           // 0-100
  isCompetitor: boolean   // ofron të njëjtin shërbim me shitësin
  isRealBusiness: boolean // kompani operuese, jo media/direktori/shoqatë/portal
  need: string            // pse do kishte nevojë (bazuar në dëshmi)
  angle: string           // 1 fjali: pika e personalizuar e kontaktit
}

export class QualifierUnavailableError extends Error {}

const BATCH_SIZE = 6

function clamp(n: unknown, lo: number, hi: number): number {
  const v = typeof n === 'number' && isFinite(n) ? n : 0
  return Math.max(lo, Math.min(hi, Math.round(v)))
}

function candidateBlock(c: CandidateForQualification, i: number): string {
  const lines = [
    `#${i + 1} id=${c.id}`,
    `name: ${c.name}`,
    c.category ? `google category: ${c.category}` : '',
    c.address ? `address: ${c.address}` : '',
    c.title ? `site title: ${c.title}` : '',
    c.description ? `meta description: ${c.description}` : '',
    c.text ? `homepage excerpt: ${c.text.slice(0, 600)}` : 'homepage excerpt: (not available)',
  ].filter(Boolean)
  return lines.join('\n')
}

async function qualifyBatch(seller: SellerContext, batch: CandidateForQualification[]): Promise<QualificationResult[]> {
  const system = `You are a strict B2B lead-qualification analyst. A seller offers a service. You receive candidate
companies (with evidence scraped from their own website / Google Maps). Decide, for EACH candidate, how likely it is
to be a genuinely interested CUSTOMER of this seller.

SELLER SERVICE: ${seller.serviceSummary}
IDEAL CUSTOMER: ${seller.idealCustomer || 'not specified — infer from the service'}
TYPES THAT ARE NEVER CUSTOMERS (competitors etc.): ${(seller.avoidTypes || []).join(', ') || 'none specified'}
SEARCH CATEGORY THAT PRODUCED THESE CANDIDATES: ${seller.industry}

Scoring rubric (be STRICT — a wrong lead wastes the seller's time and destroys trust):
- 0-10: competitor of the seller (offers the same/similar service), OR not an operating business (news/media, directory,
  association, marketplace, blog, government, portfolio/for-sale page).
- 11-40: operating business but no plausible need for this service.
- 41-64: plausible but weak or speculative need; evidence is thin.
- 65-84: clear fit — the company's size/activity/situation shows a realistic need for the service.
- 85-100: strong, EVIDENCED need (e.g. their site shows they do the thing manually, are expanding, lack the capability).

Rules:
- Base the judgement ONLY on the evidence given. If the excerpt is missing or generic, do not score above 60.
- Never invent facts about the company. "angle" must reference something actually present in the evidence.
- "need": one short sentence — why they might need the service (evidence-based).
- "angle": one short sentence (max 25 words) the seller could use to open a conversation with THIS company.
- Write need and angle in ${seller.language}.

Reply ONLY with JSON: {"results":[{"id":"...","score":0-100,"isCompetitor":bool,"isRealBusiness":bool,"need":"...","angle":"..."}]}
Include every candidate id exactly once.`

  const completion = await callGroqWithRetry(() =>
    groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: batch.map(candidateBlock).join('\n\n') },
      ],
    })
  )

  const raw = completion.choices[0]?.message?.content || '{}'
  let parsed: any
  try { parsed = JSON.parse(raw) } catch { throw new QualifierUnavailableError('Groq returned invalid JSON') }
  const arr: any[] = Array.isArray(parsed.results) ? parsed.results : []

  const byId = new Map<string, any>(arr.map((r) => [String(r.id), r]))
  return batch.map((c) => {
    const r = byId.get(c.id)
    if (!r) return { id: c.id, score: 0, isCompetitor: false, isRealBusiness: true, need: '', angle: '' } // s'u vlerësua -> s'kalon
    const isCompetitor = !!r.isCompetitor
    const isRealBusiness = r.isRealBusiness !== false
    let score = clamp(r.score, 0, 100)
    if (isCompetitor || !isRealBusiness) score = Math.min(score, 10)
    // Pa asnjë tekst si dëshmi, nuk lejojmë "besim të lartë" (mbrojtje kundër halucinacionit).
    if (!c.text && !c.description) score = Math.min(score, 60)
    return {
      id: c.id, score, isCompetitor, isRealBusiness,
      need: String(r.need || '').slice(0, 220),
      angle: String(r.angle || '').slice(0, 220),
    }
  })
}

// Vlerëson të gjithë kandidatët në grupe. Hedh QualifierUnavailableError nëse
// AI s'është i arritshëm — thirrësi vendos të mos dërgojë asgjë (më mirë 0 lead
// se lead të pavlerësuara).
export async function qualifyCandidates(
  seller: SellerContext,
  candidates: CandidateForQualification[]
): Promise<{ results: QualificationResult[]; aiCalls: number }> {
  const results: QualificationResult[] = []
  let aiCalls = 0
  for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
    const batch = candidates.slice(i, i + BATCH_SIZE)
    try {
      results.push(...(await qualifyBatch(seller, batch)))
      aiCalls++
    } catch (err: any) {
      if (err instanceof QualifierUnavailableError) throw err
      throw new QualifierUnavailableError(String(err?.message || err))
    }
  }
  return { results, aiCalls }
}
