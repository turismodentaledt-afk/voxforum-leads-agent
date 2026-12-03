// ============================================================================
// GABIMET NË GJUHË NJERËZORE — për dashboard-in e adminit (shqip). Çdo gabim teknik (mesazh API, kod, pjesë stack-u)
// kthehet në: çfarë ndodhi, pse, dhe ÇFARË TË BËSH. Asnjë "ECONNRESET" apo "P2002" nuk i shfaqet adminit.
// ============================================================================

export interface HumanError {
  title: string   // çfarë ndodhi (1 fjali)
  why: string     // pse (shkaku më i mundshëm)
  action: string  // çfarë duhet bërë
  severity: 'critical' | 'warning' | 'info'
}

const RULES: { test: RegExp; make: (raw: string) => HumanError }[] = [
  { test: /run out of searches|serpapi.*(quota|limit|plan)|\bquota\b/i, make: () => ({
    title: 'Kërkimi i kompanive u ndal: kuota e SerpApi ka mbaruar.',
    why: 'Plani i SerpApi nuk ka më kërkime të mbetura për këtë muaj.',
    action: 'Hyr te serpapi.com dhe rrit planin ose prit rinovimin e kuotës. Pastaj shtyp "Ekzekuto agjentin tani".', severity: 'critical' }) },
  { test: /invalid api key|incorrect api key|api key.*(invalid|missing)|SERPAPI_KEY missing|401|unauthorized/i, make: (r) => /groq|gpt|openai/i.test(r)
    ? { title: 'Inteligjenca artificiale (Groq) refuzoi çelësin.', why: 'GROQ_API_KEY mungon ose është i gabuar.', action: 'Kontrollo GROQ_API_KEY te Vercel (Settings → Environment Variables) dhe bëj redeploy.', severity: 'critical' }
    : { title: 'Një shërbim i jashtëm refuzoi çelësin e hyrjes.', why: 'Çelësi API mungon, ka skaduar ose është i gabuar.', action: 'Kontrollo çelësat te Vercel (GROQ_API_KEY, SERPAPI_KEY, RESEND_API_KEY) dhe bëj redeploy.', severity: 'critical' } },
  { test: /429|rate.?limit|too many requests|tokens per minute|TPM/i, make: () => ({
    title: 'Shërbimi i AI/kërkimit u ngadalësua përkohësisht (shumë kërkesa).',
    why: 'U kaluan kufijtë e shpejtësisë së Groq ose SerpApi.',
    action: 'Nuk duhet bërë gjë: sistemi provon sërish vetë. Nëse përsëritet çdo ditë, kalo në plan më të lartë.', severity: 'warning' }) },
  { test: /unsupported.*location|location.*(not|isn't|unsupported)/i, make: () => ({
    title: 'Qyteti i zgjedhur nuk u njoh nga Google.',
    why: 'Emri i qytetit nuk përputhet me asnjë vend të njohur.',
    action: 'Kërkoji klientit ta ndryshojë qytetin te "Cilësimet e kërkimit" (ose lëre bosh për kërkim në qytetet kryesore të vendit).', severity: 'warning' }) },
  { test: /domain.*(not|isn't).*verified|verify.*domain|not verified|from address|sender/i, make: () => ({
    title: 'Email-i nuk u dërgua: domeni i dërguesit nuk është i verifikuar në Resend.',
    why: 'Adresa në AGENT_EMAIL_FROM nuk i përket një domeni të verifikuar.',
    action: 'Te resend.com → Domains verifiko domenin (SPF/DKIM) dhe kontrollo AGENT_EMAIL_FROM.', severity: 'critical' }) },
  { test: /email.*(not configured|RESEND_API_KEY)|AGENT_EMAIL_FROM/i, make: () => ({
    title: 'Email-et nuk janë konfiguruar plotësisht.',
    why: 'Mungon RESEND_API_KEY ose AGENT_EMAIL_FROM.',
    action: 'Vendosi te Vercel → Environment Variables dhe bëj redeploy.', severity: 'critical' }) },
  { test: /blocked: (?:Email-et janë të ndalura|.*emergency)/i, make: () => ({
    title: 'Email-i u bllokua sepse butoni "Ndalo email-et" është aktiv.', why: 'Ke ndezur ndalimin e emergjencës.', action: 'Fike butonin te "Sistemi" kur të jesh gati të dërgosh sërish.', severity: 'info' }) },
  { test: /suppression|opted out|çregjistr/i, make: () => ({
    title: 'Email-i s’u dërgua: kompania ka kërkuar të mos kontaktohet.', why: 'Adresa është te lista e çregjistrimeve.', action: 'Asnjë veprim — kjo mbron markën tënde nga spam-i.', severity: 'info' }) },
  { test: /AI qualification unavailable/i, make: () => ({
    title: 'Agjenti nuk dërgoi lead-e sepse vlerësimi me AI nuk punoi.',
    why: 'Groq nuk u përgjigj ose ktheu përgjigje të pavlefshme. Sistemi qëllimisht nuk dërgon lead të pavlerësuara.',
    action: 'Provo "Ekzekuto agjentin tani" pas disa minutash; nëse vazhdon, kontrollo GROQ_API_KEY dhe statusin e Groq.', severity: 'warning' }) },
  { test: /ENOTFOUND|ECONNRESET|ECONNREFUSED|ETIMEDOUT|fetch failed|network|timed? ?out|aborted/i, make: () => ({
    title: 'Lidhja me një shërbim të jashtëm dështoi përkohësisht.',
    why: 'Faqja e kompanisë ose API-ja nuk u përgjigj në kohë.',
    action: 'Zakonisht kalon vetë. Nëse përsëritet shpesh, kontrollo statusin e shërbimit përkatës.', severity: 'warning' }) },
  { test: /P2002|unique constraint/i, make: () => ({
    title: 'Sistemi u përpoq të ruante një të dhënë që ekziston tashmë.', why: 'Dy veprime të njëjta ndodhën njëkohësisht.', action: 'Nuk duhet bërë gjë — i dyti u injorua.', severity: 'info' }) },
  { test: /P1001|P1002|P1017|can't reach database|connection (?:terminated|refused)|too many connections|Timed out fetching a new connection/i, make: () => ({
    title: 'Databaza nuk u arrit.', why: 'Supabase nuk u përgjigj ose u arrit kufiri i lidhjeve.',
    action: 'Kontrollo DATABASE_URL (përdor "pooler", porti 6543, me ?pgbouncer=true) dhe statusin e Supabase.', severity: 'critical' }) },
  { test: /relation .* does not exist|P2021|P2022|column .* does not exist/i, make: () => ({
    title: 'Databaza nuk është përditësuar me strukturën e re.', why: 'Mungon një tabelë/kolonë nga schema-update.sql.',
    action: 'Hap Supabase → SQL Editor dhe ekzekuto përmbajtjen e schema-update.sql.', severity: 'critical' }) },
  { test: /POK|webhook.*(invalid|signature)|amount mismatch|shumë/i, make: () => ({
    title: 'Problem me pagesën me kartë.', why: 'Njoftimi i pagesës nuk u verifikua ose shuma nuk përputhej.',
    action: 'Hap "Faturimi" dhe kontrollo faturën; nëse ke marrë paratë, shtyp "Shëno si paguar".', severity: 'critical' }) },
  { test: /Could not allocate an invoice number/i, make: () => ({
    title: 'Fatura nuk u krijua (numër i zënë).', why: 'Shumë porosi njëkohësisht.', action: 'Klienti të provojë sërish pas pak sekondash.', severity: 'warning' }) },
  { test: /time budget|deadline|FUNCTION_INVOCATION_TIMEOUT|maxDuration/i, make: () => ({
    title: 'Run-i u ndërpre sepse mbaroi koha e lejuar për një ekzekutim.', why: 'Plani Hobby i Vercel e kufizon çdo funksion në 5 minuta.',
    action: 'Nuk ka humbje: klientët e mbetur vazhdojnë në ekzekutimin e radhës. Nëse ndodh shpesh, shtyp "Ekzekuto agjentin tani".', severity: 'info' }) },
]

export function explainError(raw: string | null | undefined): HumanError {
  const text = String(raw || '').trim()
  if (!text) return { title: 'Ndodhi një gabim pa detaje.', why: 'Sistemi nuk ruajti shkakun.', action: 'Provo sërish; nëse përsëritet, shiko Logs te Vercel.', severity: 'warning' }
  for (const r of RULES) if (r.test.test(text)) return r.make(text)
  return {
    title: 'Ndodhi një gabim i papritur.',
    why: 'Shkaku nuk njihet automatikisht.',
    action: 'Provo sërish. Nëse përsëritet, hap Logs te Vercel dhe kërko këtë orë; detajet teknike janë më poshtë.',
    severity: 'warning',
  }
}
