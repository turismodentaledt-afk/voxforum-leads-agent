import { prisma } from './prisma'

interface LogEmailInput {
  leadId?: string | null
  recipient: string
  subject: string
  status: 'draft' | 'sent' | 'failed' | 'bounced' | 'replied'
  error?: string
}

export async function logEmail(input: LogEmailInput) {
  await prisma.emailLog.create({
    data: {
      leadId: input.leadId ?? null,
      recipient: input.recipient,
      subject: input.subject,
      status: input.status,
      error: input.error,
      sentAt: input.status === 'sent' ? new Date() : null,
    },
  })
}
