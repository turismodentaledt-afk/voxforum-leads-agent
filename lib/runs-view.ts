import { explainError } from './errors-human'

// Përgatit një AgentRun për dashboard: gabimet teknike kthehen në tekst njerëzor (shqip) dhe statistikat në përmbledhje të lexueshme.
export function presentRun(run: any) {
  const s = run.stats || {}
  const lines: string[] = []
  if (s.skipped === 'search_stopped') lines.push('Kërkimi u kalua: butoni "Ndalo kërkimin" ishte aktiv.')
  else if (s.skipped === 'student_stopped') lines.push('Studenti e ka ndaluar kërkimin e punëve.')
  else if (typeof s.discovered === 'number') {
    lines.push(`Gjetën ${s.discovered} kompani${s.location ? ` në ${s.location}` : ''}; ${s.skippedKnown ?? 0} i kishim parë më parë.`)
    if (s.aiEvaluated != null) lines.push(`${s.aiEvaluated} u vlerësuan nga AI (${s.aiCalls ?? 0} thirrje).`)
    const rej: string[] = []
    if (s.lowFit) rej.push(`${s.lowFit} me përshtatje të ulët`)
    if (s.competitors) rej.push(`${s.competitors} konkurrentë`)
    if (s.notBusiness) rej.push(`${s.notBusiness} jo-biznese (media, direktori…)`)
    if (s.unreachable) rej.push(`${s.unreachable} me faqe të paarritshme`)
    if (s.noContact) rej.push(`${s.noContact} pa kontakt të gjetur`)
    if (rej.length) lines.push(`Refuzuar: ${rej.join(', ')}.`)
    lines.push(`Të pranuara dhe dërguar: ${s.accepted ?? 0}.`)
  }
  for (const n of s.notes || []) lines.push(`⚠ ${n}`)
  if (s.deadlineReached) lines.push('Koha e lejuar mbaroi; pjesa e mbetur vazhdon në ekzekutimin e radhës.')
  if (s.email) {
    const st: Record<string, string> = { sent: 'u dërgua te klienti', redirected: 'u ridrejtua te email-i i testit (modalitet TEST)', blocked: 'NUK u dërgua (bllokuar)', failed: 'dështoi' }
    lines.push(`Email-i ${st[s.email.status] || s.email.status}${s.email.reason ? ` — ${explainError(s.email.reason).title}` : ''}.`)
  }
  return {
    ...run,
    summary: lines,
    human: run.error && run.error !== 'time budget' ? explainError(run.error) : null,
    searches: (run.searches || []).map((x: any) => ({ ...x, human: x.error ? explainError(x.error) : null })),
  }
}
