import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export type ReplyClassification = 'positive' | 'neutral' | 'negative'

// 1 thirrje Groq për ÇDO përgjigje REALE të marrë (jo për çdo kompani të
// kërkuar) — volum i vogël, i nxitur nga ngjarje, s'ringjall rate-limit-in.
// "positive" = interes real i qartë (takim/thirrje/demo/çmime me synim).
// "negative" = refuzim eksplicit. "neutral" = gjithçka tjetër (auto-reply etj).
export async function classifyReply(replyText: string): Promise<ReplyClassification> {
  const trimmed = replyText.slice(0, 2500)
  try {
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Klasifiko një përgjigje email nga një kompani që mori një email prezantimi biznesi.
Kthe "positive" VETËM nëse përgjigjja shfaq interes të qartë real: kërkon takim, thirrje, demo,
pyet për çmime/detaje me synim të qartë, ose pranon të flasë më tej. Kthe "negative" nëse refuzon
eksplicit ose kërkon të hiqet nga lista. Kthe "neutral" për gjithçka tjetër (auto-reply "jashtë
zyre", pyetje e paqartë). Në rast dyshimi mes positive/neutral, zgjidh "neutral".
Përgjigju VETËM me JSON: {"classification": "positive"|"neutral"|"negative"}`,
        },
        { role: 'user', content: trimmed },
      ],
    })
    const parsed = JSON.parse(completion.choices[0]?.message?.content || '{}')
    if (parsed.classification === 'positive' || parsed.classification === 'negative') return parsed.classification
    return 'neutral'
  } catch {
    return 'neutral' // nëse Groq dështon, përgjigjja përcillet gjithsesi
  }
}
