import { prisma } from '@/lib/prisma'
import { verifyResetToken } from '@/lib/auth-token'
import { passwordFingerprint } from '@/lib/password'
import { ResetForm } from '@/components/AuthForms'
import Message from '@/components/Message'

export const dynamic = 'force-dynamic'

export default async function ResetPassword({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  const decoded = await verifyResetToken(t)
  const account = decoded ? await prisma.trialParticipant.findUnique({ where: { participantId: decoded.participantId } }) : null
  if (!decoded || !account || passwordFingerprint(account.passwordHash) !== decoded.fp) {
    return <Message title="Link expired" text="This link is invalid, expired or was already used. Request a new one from the login page." />
  }
  return (
    <main className="center-page">
      <div className="card card-narrow">
        <h1 className="h1">Choose a new password</h1>
        <p className="muted" style={{ marginBottom: 18 }}>For {account.email}</p>
        <ResetForm token={t!} />
      </div>
    </main>
  )
}
