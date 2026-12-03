import { prisma } from '@/lib/prisma'
import { verifyLeadToken } from '@/lib/auth-token'
import ContactForm from '@/components/ContactForm'
import { dict } from '@/lib/i18n'
import Message from '@/components/Message'

export const dynamic = 'force-dynamic'

// Version SPONSOR i /agent-contact — hapet nga linku te email-i i leads-eve të sponsorit.
export default async function SponsorAgentContactPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  const leadId = await verifyLeadToken(t)
  if (!leadId) return <Message title="Invalid link" text="This link is invalid or has expired." />

  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead || !lead.sponsorId) return <Message title="Not found" text="This lead could not be found." />
  if (lead.agentContactRequested) return <Message title="Already sent" text={`We already reached out to ${lead.companyName} on your behalf.`} />
  if (!lead.contactEmail) return <Message title="No email on file" text="We don't have a contact email for this company yet." />

  return (
    <main className="center-page">
      <div className="card card-narrow">
        <h1 className="h1">Let us reach out for you?</h1>
        <p className="muted" style={{ marginBottom: 16 }}>We'll write and send a short, professional introduction email to this company.</p>
        <div className="card" style={{ marginBottom: 18, background: 'var(--surface-2)', boxShadow: 'none' }}>
          <strong>{lead.companyName}</strong>
          <div className="faint" style={{ fontSize: 13, marginTop: 4 }}>{lead.website} · {lead.contactEmail}</div>
        </div>
        <ContactForm endpoint="/api/leads/sponsor-agent-contact" token={t!} preview={false} T={dict('en').ui.contact} />
      </div>
    </main>
  )
}
