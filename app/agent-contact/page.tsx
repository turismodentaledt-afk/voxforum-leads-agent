import { prisma } from '@/lib/prisma'
import { verifyLeadToken } from '@/lib/auth-token'
import { redirect } from 'next/navigation'
import { resolveCustomer } from '@/lib/customer-auth'
import { localeOfParticipant, dict, fmt } from '@/lib/i18n'
import ContactForm from '@/components/ContactForm'
import Message from '@/components/Message'

export const dynamic = 'force-dynamic'

// Kërkon LOGIN (dhe që lead-i të jetë i klientit): kjo faqe çon te dërgimi i email-it drejt një kompanie.
export default async function AgentContactPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  const who = await resolveCustomer()
  if (!who) redirect(`/login?next=${encodeURIComponent(`/agent-contact?t=${t ?? ''}`)}`)
  const leadId = await verifyLeadToken(t)
  if (!leadId) return <Message title="—" text="This link is invalid or has expired." />

  const lead = await prisma.lead.findUnique({ where: { id: leadId }, include: { participant: { include: { serviceProfile: true } } } })
  if (!lead || lead.participantId !== who.participantId) return <Message title="—" text="This lead could not be found in your account." />
  const T = dict(localeOfParticipant(lead.participant)).ui.contact
  if (lead.agentContactRequested) return <Message title={T.already} text={fmt(T.alreadyText, { company: lead.companyName })} />
  if (!lead.contactEmail) return <Message title={T.noEmail} text={T.noEmailText} />

  return (
    <main className="center-page">
      <div className="card card-narrow">
        <h1 className="h1">{T.title}</h1>
        <p className="muted" style={{ marginBottom: 16 }}>{T.intro}</p>
        <div className="card" style={{ marginBottom: 18, background: 'var(--surface-2)', boxShadow: 'none' }}>
          <div className="row-between">
            <strong>{lead.companyName}</strong>
            {lead.confidence != null && <span className="badge badge-brand">{lead.confidence}%</span>}
          </div>
          <div className="faint" style={{ fontSize: 13, marginTop: 4 }}>{lead.website} · {lead.contactEmail}</div>
          <div className="reason" style={{ marginTop: 10, background: 'var(--surface)' }}>{lead.reasonMatched}</div>
        </div>
        <ContactForm endpoint="/api/leads/agent-contact" token={t!} preview T={T} />
      </div>
    </main>
  )
}
