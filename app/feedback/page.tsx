import { prisma } from '@/lib/prisma'
import { verifyLeadToken } from '@/lib/auth-token'
import { localeForParticipantId } from '@/lib/locale-db'
import { dict } from '@/lib/i18n'
import Message from '@/components/Message'
import FeedbackButtons from './FeedbackButtons'

export const dynamic = 'force-dynamic'

// Link veprimi (token vetëm për këtë lead; s'hap të dhëna të llogarisë). Gjuha = gjuha e klientit.
export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  const leadId = await verifyLeadToken(t)
  if (!leadId) return <Message title="—" text="This link is invalid or has expired." />
  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead) return <Message title="—" text="Lead not found." />
  const T = dict(lead.participantId ? await localeForParticipantId(lead.participantId) : 'en').ui.feedback

  return (
    <main className="center-page">
      <div className="card card-narrow">
        <h1 className="h1">{T.title}</h1>
        <p className="muted" style={{ marginBottom: 18 }}><strong>{lead.companyName}</strong> · {lead.website}</p>
        <FeedbackButtons token={t!} T={T} />
      </div>
    </main>
  )
}
