import { prisma } from './prisma'

// Lista globale e bllokimit: çdo adresë që kërkoi çregjistrim (ose iu
// përgjigj negativisht, ose u kthye si e pavlefshme) NUk kontaktohet më
// kurrë nga asnjë përdorues i sistemit. Kontrollohet para ÇDO dërgimi drejt
// një pale të tretë (agent-contact, follow-up, sponsor-agent-contact).
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export async function isSuppressed(email: string | null | undefined): Promise<boolean> {
  if (!email) return false
  const addr = normalizeEmail(email)
  const domain = addr.split('@')[1]
  const hit = await prisma.suppressedEmail.findFirst({
    where: { OR: [{ email: addr }, ...(domain ? [{ email: `@${domain}` }] : [])] },
    select: { id: true },
  })
  return !!hit
}

export async function suppressEmail(email: string, reason: string, domainWide = false) {
  const addr = normalizeEmail(email)
  const key = domainWide ? `@${addr.split('@')[1]}` : addr
  await prisma.suppressedEmail.upsert({
    where: { email: key },
    create: { email: key, reason },
    update: { reason },
  })
}
