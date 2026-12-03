import { prisma } from './prisma'
import { searchJobs, SerpApiError } from './serpapi'
import { localeOfParticipant } from './i18n'
import { delivered } from './mailer'
import { resolveLocation } from './geo'
import { canSearch } from './agent-settings'
import { sendStudentJobsEmail } from './resend'

const JOBS_PER_DAY_MAX = 5

// STUDENT JOB SEARCH ENGINE — plotësisht i ndarë nga motori i kompanive
// (Participant Lead Engine). Kërkon vetëm postime pune/intership TË
// FRESKËTA (chips=date_posted:month te lib/serpapi.ts -> searchJobs),
// 0 scraping website-sh, 0 thirrje Groq gjatë kërkimit — kosto minimale,
// pikërisht siç u kërkua. Ndalon vetë kur participant.jobSearchStoppedAt
// vendoset (klikimi "e gjeta"/"ndalo" te /api/leads/student-stop).
export async function sendJobSearchForStudent(participant: any, profile: any, settings: any) {
  const run = await prisma.agentRun.create({
    data: { sourceType: 'STUDENT_JOB_SEARCH', participantId: participant.participantId, status: 'RUNNING' },
  })
  const startedAt = Date.now()

  try {
    if (!canSearch(settings)) {
      await prisma.agentRun.update({
        where: { id: run.id },
        data: { status: 'COMPLETED', stats: { skipped: 'search_stopped' }, finishedAt: new Date(), durationMs: Date.now() - startedAt },
      })
      return
    }

    // Nëse studenti tashmë ka klikuar "e gjeta"/"ndalo" — s'kërkojmë fare,
    // pavarësisht si u thirr funksioni (mbrojtje shtesë krahas filtrit të
    // participantëve aktivë te cron-i).
    if (participant.jobSearchStoppedAt) {
      await prisma.agentRun.update({
        where: { id: run.id },
        data: { status: 'COMPLETED', stats: { skipped: 'student_stopped' }, finishedAt: new Date(), durationMs: Date.now() - startedAt },
      })
      return
    }

    const alreadySent = await prisma.lead.findMany({
      where: { participantId: participant.participantId, sourceType: 'STUDENT_JOB_SEARCH' },
      select: { website: true }, // "website" mbahet si apply-link për job leads
    })
    const alreadySentLinks = new Set(alreadySent.map((l: { website: string }) => l.website))

    const foundJobs: any[] = []
    const executedQueries: string[] = []
    let totalResults = 0

    for (const query of profile.targetIndustries) {
      if (foundJobs.length >= JOBS_PER_DAY_MAX) break
      executedQueries.push(query)
      const searchStartedAt = Date.now()

      try {
        const { results, resultsCount } = await searchJobs(query, resolveLocation(profile))
        totalResults += resultsCount

        await prisma.searchLog.create({
          data: {
            runId: run.id, sourceType: 'STUDENT_JOB_SEARCH', participantId: participant.participantId,
            query, purpose: 'student_job_search', resultsCount, durationMs: Date.now() - searchStartedAt, status: 'ok',
          },
        })

        for (const job of results) {
          if (foundJobs.length >= JOBS_PER_DAY_MAX) break
          if (alreadySentLinks.has(job.applyLink)) continue
          alreadySentLinks.add(job.applyLink) // mbron edhe brenda të njëjtit run, jo vetëm nga runs të mëparshëm

          foundJobs.push({
            runId: run.id,
            sourceType: 'STUDENT_JOB_SEARCH',
            companyName: job.company || 'Unknown company',
            website: job.applyLink,
            contactSource: 'n/a',
            industryMatched: query,
            jobTitle: job.title,
            jobPostedAt: job.postedAt,
            reasonMatched: job.postedAt ? `Posted ${job.postedAt}` : `Matches "${query}"`,
          })
        }
      } catch (err: any) {
        await prisma.searchLog.create({
          data: {
            runId: run.id, sourceType: 'STUDENT_JOB_SEARCH', participantId: participant.participantId,
            query, purpose: 'student_job_search', durationMs: Date.now() - searchStartedAt, status: 'error', error: String(err?.message || err),
          },
        })
      }
    }

    if (foundJobs.length === 0) {
      await prisma.agentRun.update({
        where: { id: run.id },
        data: {
          status: 'COMPLETED', searchQueries: executedQueries, resultsCount: totalResults,
          uniqueCandidates: 0, qualifiedCount: 0, emailsSent: 0,
          finishedAt: new Date(), durationMs: Date.now() - startedAt,
        },
      })
      return
    }

    await prisma.lead.createMany({
      data: foundJobs.map((j) => ({ ...j, participantId: participant.participantId })),
    })

    // Porta e email-eve zbaton TEST/LIVE/emergjencën; gjuha = gjuha e vendit të kërkimit.
    const mail = await sendStudentJobsEmail({ to: participant.email, name: participant.name, locale: localeOfParticipant(participant), jobs: foundJobs })
    const emailsSent = delivered(mail) ? 1 : 0

    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: 'COMPLETED', searchQueries: executedQueries, resultsCount: totalResults,
        uniqueCandidates: foundJobs.length, qualifiedCount: foundJobs.length, emailsSent,
        finishedAt: new Date(), durationMs: Date.now() - startedAt,
      },
    })
  } catch (err: any) {
    await prisma.agentRun.update({
      where: { id: run.id },
      data: { status: 'FAILED', error: String(err?.message || err), finishedAt: new Date(), durationMs: Date.now() - startedAt },
    })
  }
}
