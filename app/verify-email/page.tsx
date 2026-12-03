import { prisma } from '@/lib/prisma'
import { verifyVerifyToken } from '@/lib/auth-token'
import Message from '@/components/Message'

export const dynamic = 'force-dynamic'

export default async function VerifyEmail({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  const d = await verifyVerifyToken(t)
  if (!d) return <Message title="Link expired" text="This confirmation link is invalid or has expired. Log in and request a new one from your account page." />
  // Vetëm nëse email-i i llogarisë është ende ai që u konfirmua.
  await prisma.trialParticipant.updateMany({
    where: { email: d.email, emailVerifiedAt: null },
    data: { emailVerifiedAt: new Date() },
  })
  return (
    <main className="center-page">
      <div className="card card-narrow" style={{ textAlign: 'center' }}>
        <h1 className="h1">Email confirmed ✅</h1>
        <p className="muted" style={{ marginBottom: 16 }}>Thank you — your email address is verified.</p>
        <a className="btn btn-primary" href="/my-leads">Go to my dashboard</a>
      </div>
    </main>
  )
}
