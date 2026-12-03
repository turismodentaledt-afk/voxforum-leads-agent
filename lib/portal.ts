import { prisma } from './prisma'
import { requireCustomer } from './customer-auth'
import { dict, localeOfParticipant } from './i18n'

// Kontekst i përbashkët për faqet e klientit: kërkon login, ngarkon klientin + profilin dhe gjuhën e tij.
export async function loadPortal(next: string) {
  const who = await requireCustomer(next)
  const participant = await prisma.trialParticipant.findUnique({
    where: { participantId: who.participantId },
    include: { serviceProfile: true },
  })
  if (!participant) {
    const { redirect } = await import('next/navigation')
    redirect('/login')
  }
  const p = participant!
  const locale = localeOfParticipant(p)
  return { participant: p, locale, D: dict(locale), ui: dict(locale).ui }
}
