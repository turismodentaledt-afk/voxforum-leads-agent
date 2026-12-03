import { prisma } from '@/lib/prisma'
import { verifyUnsubscribeToken } from '@/lib/auth-token'
import { localeForParticipantId } from '@/lib/locale-db'
import { dict } from '@/lib/i18n'
import UnsubscribeButton from './UnsubscribeButton'

export const dynamic = 'force-dynamic'

// Faqja e marrësit (kompani): gjuha = gjuha e email-it që mori (= gjuha e vendit të kërkimit të klientit).
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  const leadId = await verifyUnsubscribeToken(t)
  let locale: 'en' | 'sq' | 'de' | 'it' = 'en'
  if (leadId) {
    const lead = await prisma.lead.findUnique({ where: { id: leadId }, select: { participantId: true } })
    if (lead?.participantId) locale = await localeForParticipantId(lead.participantId)
  }
  const U = dict(locale).unsub

  return (
    <main className="center-page">
      <div className="card card-narrow">
        {leadId ? (
          <>
            <h1 className="h1">{U.title}</h1>
            <p className="muted" style={{ marginBottom: 20 }}>{U.text}</p>
            <UnsubscribeButton token={t!} T={U} />
          </>
        ) : (
          <>
            <h1 className="h1">{U.invalidTitle}</h1>
            <p className="muted">{U.invalidText}</p>
          </>
        )}
      </div>
    </main>
  )
}
