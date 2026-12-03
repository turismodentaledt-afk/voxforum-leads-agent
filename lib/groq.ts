import Groq from 'groq-sdk'

export const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// Filtër i LIRË (0 tokenë Groq) — refuzon menjëherë rastet E QARTA (media,
// shoqata, direktori, wiki) PARA se të shpenzohet një thirrje Groq. Groq
// mbetet i domosdoshëm për rastet e PAQARTA (kjo s'zëvendësohet dot me
// rregulla — dallimi mes "startup real" dhe "faqe LAJMESH për startup-e"
// kërkon kuptim gjuhësor, jo thjesht fjalëkyçe, siç u pa praktikisht me
// "Startup-Verband" që s'ka asnjë fjalëkyç "media" apo "news" fare).
const OBVIOUS_NON_COMPANY_PATTERNS = [
  /\bverband\b/i, /\be\.?v\.?\b/i, /\bverein\b/i, // shoqata gjermane
  /\bnachrichten\b/i, /\bmagazin\b/i, /\bredaktion\b/i, /\bzeitung\b/i, // media gjermane
  /\bnews\b/i, /\bblog\b/i, /\bmagazine\b/i, // media anglisht
  /\bwikipedia\b/i, /\bwikimedia\b/i,
  /\bverzeichnis\b/i, /\bdirectory\b/i, // direktori
  /\bportfolio\b/i, /\bfor sale\b/i, /\bin vendita\b/i, // listime investimi, jo kompani operuese
]

// Kontrollon VETËM emrin e kompanisë (titullin nga rezultati i kërkimit) —
// JO tekstin e faqes. Pse: 500 karakteret e para të çdo faqeje interneti
// janë ZAKONISHT menyja e navigimit ("Home · About · News · Blog ·
// Contact..."), e cila e ka "News"/"Blog" në PRAKTIKISHT ÇDO website
// biznesi normal (link në meny) — kontrollimi i tekstit të faqes rezultoi
// (praktikisht, i verifikuar) të refuzonte 45/45 kompani REALE, sepse çdo
// menu navigimi e kishte fjalën "News" apo "Blog" diku. Emri i kompanisë
// është sinjal shumë më i pastër: "Startup-Verband" në EMËR ka kuptim
// real ("kjo ËSHTË një shoqatë"); fjala "News" në menynë e një website-i
// ndërtimi s'do të thotë asgjë për natyrën e vetë kompanisë.
export function isObviouslyNotACompany(companyName: string): boolean {
  return OBVIOUS_NON_COMPANY_PATTERNS.some((p) => p.test(companyName))
}

// Llogaria aktuale Groq ka limit mjaft të ulët (8000 tokenë/minutë,
// "on_demand tier") — me disa kompani të përpunuara paralelisht, ky limit
// mund të goditet shpesh (429 rate_limit_exceeded). Në vend që gjithë run-i
// të dështojë (FAILED) kur ndodh kjo, PRESIM sa Groq vetë thotë ("try again
// in X seconds", të dhëna te vetë gabimi) dhe rihasim automatikisht —
// kompania thjesht vonohet pak sekonda, s'humbet fare.
export async function callGroqWithRetry<T>(fn: () => Promise<T>, maxRetries = 4): Promise<T> {
  let lastError: any
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (err: any) {
      lastError = err
      const status = err?.status || err?.response?.status
      if (status !== 429) throw err // gabim tjetër -> s'ka kuptim ta rihasim

      // Groq e kthen kohën e pritjes brenda mesazhit (p.sh. "try again in
      // 4.335s") — e nxjerrim nëse mundemi, ndryshe rritje eksponenciale.
      const msg = String(err?.message || err?.error?.message || '')
      const match = msg.match(/try again in ([\d.]+)s/i)
      const waitMs = match ? Math.ceil(parseFloat(match[1]) * 1000) + 500 : 2000 * Math.pow(2, attempt)

      if (attempt === maxRetries) break
      await new Promise((r) => setTimeout(r, waitMs))
    }
  }
  throw lastError
}

// Hapi 1: transkripton skedarin audio TË PASTËR (vetëm një folës,
// ardhur nga LiveKit Participant Egress — jo audio i përzier).
export async function transcribeSpeakerAudio(audioUrl: string): Promise<string> {
  const audioRes = await fetch(audioUrl)
  const audioBuffer = await audioRes.arrayBuffer()

  const transcription = await groq.audio.transcriptions.create({
    file: new File([audioBuffer], 'speaker.mp4'),
    model: 'whisper-large-v3',
    response_format: 'text',
  })

  return (transcription as unknown as string).trim()
}

interface ServiceProfileResult {
  serviceSummary: string
  targetIndustries: string[]
  participantType: 'business' | 'student'
  // Klienti ideal në 1-2 fjali (madhësia, nevoja, sinjalet) + llojet që NUK
  // duhet kurrë të dalnë (konkurrentë). Përdoren nga lead-qualifier.
  idealCustomer: string
  avoidTypes: string[]
}

// Hapi 2 — DHE E VETMJA PIKË TJETËR ku përdoret Groq gjatë gjithë sistemit
// (asnjë thirrje tjetër Groq gjatë vetë kërkimit të leads-eve/punëve, siç
// u kërkua eksplicit — kualifikimi dhe nxjerrja e kontaktit tani janë 100%
// rregulla+regex, shih lib/contact-scraper.ts dhe lib/serpapi.ts).
// Nxjerr profilin e shërbimit + harton industritë RELEVANTE (jo konkurrentë,
// por klientë/bashkëpunëtorë logjikë), OSE — nëse personi është student/
// kërkues pune — kalon në "Student Mode" (shih lib/student-engine.ts).
export async function extractServiceProfile(transcript: string): Promise<ServiceProfileResult> {
  const completion = await callGroqWithRetry(() =>
    groq.chat.completions.create({
      model: 'openai/gpt-oss-120b', // llama-3.3-70b-versatile u nxor nga perdorimi 16 gusht 2026
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Je një analist biznesi. Të jepet transkripti i fjalës së VETËM NJË personi
nga një diskutim. Së pari VENDOS cili nga 2 rastet përshkruan më mirë këtë person:

RASTI "business": ofron një shërbim/produkt si biznes/freelancer (rasti i zakonshëm).
1. Përmblidh në 1-2 fjali çfarë shërbimi/produkti ofron.
2. Nxirr një listë prej 6-10 KATEGORISH BIZNESI (jo vetëm 3-6 — duam "rezervë"
   të mjaftueshme që sistemi të mos "mbetet pa industri" nëse disa dalin
   jorelevante më vonë nga feedback-u i participant-it) që do të kishin
   nevojë REALE për këtë shërbim si klientë/bashkëpunëtorë (JO konkurrentë
   të drejtpërdrejtë të tij). Shembull: dikush ofron kontabilitet ->
   ["software firms","restaurants","clinics","retail stores",
   "construction companies","real estate agencies","law firms",
   "e-commerce stores"], JO ["accounting firms"].

RASTI "student": ËSHTË STUDENT ose flet EKSPLICITISHT se po kërkon PUNË/INTERSHIP
për VETE (jo që ofron shërbim). Shembuj sinjalesh: "jam student", "po kërkoj punë",
"po kërkoj intership", "sapo diplomova", "kërkoj një pozicion si...".
1. serviceSummary: përmblidh fushën/rolin që kërkon (p.sh. "kërkon intership si
   zhvillues software" ose "student ekonomiku, kërkon punë entry-level marketing").
2. targetIndustries: 3-5 TERMA KËRKIMI PUNËSH real (do përdoren direkt si query te
   Google Jobs) — p.sh. ["software developer internship","junior backend developer",
   "computer science internship"]. JO kategori biznesi si rasti "business".

3. idealCustomer: 1-2 fjali në anglisht që përshkruajnë KLIENTIN IDEAL KONKRET — jo thjesht
   industrinë, por çfarë lloj kompanie (madhësi, situatë, nevojë e dukshme) do ta blinte realisht.
   Shembull: "Small restaurants and cafes with their own website that likely handle bookkeeping
   manually and have no in-house accountant."
4. avoidTypes: 3-6 lloje kompanish që NUK janë klientë dhe duhen përjashtuar PA FAJ (konkurrentë
   të drejtpërdrejtë, agjenci që ofrojnë të njëjtin shërbim, shoqata, media). Në anglisht.
   Shembull për kontabilitet: ["accounting firms","tax consultants","bookkeeping services"].

Për rastin "student": idealCustomer = "" dhe avoidTypes = [].

Përgjigju VETËM me JSON: {"participantType": "business"|"student", "serviceSummary": "...",
"targetIndustries": ["...", "..."], "idealCustomer": "...", "avoidTypes": ["...", "..."]}
Nëse transkripti është shumë i shkurtër ose i paqartë për të nxjerrë diçka të sigurt,
kthe targetIndustries si listë bosh dhe participantType "business" (default) — mos hamendëso.`,
        },
        { role: 'user', content: transcript.slice(0, 8000) },
      ],
    })
  )

  const raw = completion.choices[0]?.message?.content || '{}'
  const parsed = JSON.parse(raw)
  return {
    serviceSummary: parsed.serviceSummary || '',
    targetIndustries: Array.isArray(parsed.targetIndustries) ? parsed.targetIndustries : [],
    participantType: parsed.participantType === 'student' ? 'student' : 'business',
    idealCustomer: typeof parsed.idealCustomer === 'string' ? parsed.idealCustomer.slice(0, 400) : '',
    avoidTypes: Array.isArray(parsed.avoidTypes) ? parsed.avoidTypes.filter((x: unknown) => typeof x === 'string').slice(0, 8) : [],
  }
}

// ZBULIM INDUSTRISH TË REJA — thirret VETËM kur "rezerva" e industrive
// (targetIndustries origjinale) po shterrohet nga feedback negativ (shih
// lib/learning-engine.ts). Kjo ËSHTË Groq, por thirrje TË RRALLA, të
// nxitura nga ngjarje (jo brenda vetë loop-it të kërkimit ditor për çdo
// kompani) — s'e prek fare limitin e rate-it (8000 TPM) që patëm më parë,
// sepse ndodh shumë rrallë (vetëm kur nevojitet rimbushje), jo çdo ditë
// për çdo participant.
export async function discoverNewIndustries(
  serviceSummary: string,
  excludeIndustries: string[]
): Promise<string[]> {
  const completion = await callGroqWithRetry(() =>
    groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      temperature: 0.5, // pak më kreativ se zakonisht — duam ide TË REJA, jo përsëritje
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Të jepet përmbledhja e shërbimit të një personi, dhe një listë kategorish
biznesi që TASHMË u provuan (disa prej tyre rezultuan jorelevante sipas feedback-ut real të
personit). Nxirr 3-4 KATEGORI TË REJA biznesi (klientë/bashkëpunëtorë të mundshëm), TË
NDRYSHME nga ato të provuara — mendo drejtime alternative që s'ishin konsideruar më parë.
Përgjigju VETËM me JSON: {"industries": ["...", "..."]}`,
        },
        {
          role: 'user',
          content: `Shërbimi: ${serviceSummary}\nKategori tashmë të provuara (mos i përsërit): ${excludeIndustries.join(', ')}`,
        },
      ],
    })
  )

  const raw = completion.choices[0]?.message?.content || '{}'
  const parsed = JSON.parse(raw)
  const industries = Array.isArray(parsed.industries) ? parsed.industries : []
  // Mbrojtje shtesë: hiq çdo mbivendosje edhe nëse Groq gaboi dhe përsëriti diçka.
  const excludeLower = new Set(excludeIndustries.map((i) => i.toLowerCase()))
  return industries.filter((i: string) => !excludeLower.has(i.toLowerCase()))
}


// Përkthen emrat e industrive (p.sh. "restaurants") në gjuhën e vendit, për kërkim lokal më të saktë. Kthen { origjinali: i përkthyeri }.
export async function translateIndustries(industries: string[], language: string): Promise<Record<string, string>> {
  const completion = await callGroqWithRetry(() =>
    groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `Translate each business-category search term into ${language}, using the wording a local person would type into Google Maps. Keep it short (1-3 words). Reply ONLY with JSON: {"terms":{"<original>":"<translation>", ...}} and include every original exactly once.` },
        { role: 'user', content: JSON.stringify(industries) },
      ],
    })
  )
  const parsed = JSON.parse(completion.choices[0]?.message?.content || '{}')
  const out: Record<string, string> = {}
  for (const i of industries) {
    const t = parsed?.terms?.[i]
    out[i] = typeof t === 'string' && t.trim() ? t.trim().slice(0, 60) : i
  }
  return out
}
