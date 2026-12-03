import { prisma } from './prisma'
import { localeOfParticipant, type Locale } from './i18n'

// Gjuha e një klienti sipas ID-së (zgjedhja e tij, ose gjuha e vendit ku kërkon lead).
export async function localeForParticipantId(participantId: string): Promise<Locale> {
  const p = await prisma.trialParticipant.findUnique({
    where: { participantId }, select: { locale: true, serviceProfile: { select: { countryCode: true, city: true, location: true } } },
  })
  return localeOfParticipant(p)
}
