import { prisma } from './prisma'

// ============================================================================
// ÇMIMI I VITIT — i vetmi burim i së vërtetës. Admini vendos te dashboard:
//   • çmimin standard (p.sh. 600€)
//   • promocionin (p.sh. 500€) me ndezje/fikje dhe datë mbarimi
//   • kode promocionale me çmim të caktuar (p.sh. FRIEND500)
// Klienti paguan çmimin që llogaritet KËTU në momentin e pagesës; ai çmim
// kyçet te TrialParticipant.signupPriceEur dhe te Payment.
// ============================================================================

export interface PriceQuote {
  priceEur: number
  standardPriceEur: number
  kind: 'standard' | 'promo' | 'code'
  label: string | null     // p.sh. "Black Friday" ose "Code FRIEND500"
  promoCode: string | null // vetëm nëse kodi u pranua
  codeError: string | null // arsyeja nëse kodi u refuzua
  promoEndsAt: Date | null
}

export async function getPricingSettings() {
  return prisma.pricingSettings.upsert({
    where: { id: 'singleton' },
    create: { id: 'singleton' },
    update: {},
  })
}

export async function resolvePrice(rawCode?: string | null): Promise<PriceQuote> {
  const s = await getPricingSettings()
  const now = new Date()
  const standard = s.standardPriceEur

  let priceEur = standard
  let kind: PriceQuote['kind'] = 'standard'
  let label: string | null = null
  let promoEndsAt: Date | null = null

  const promoLive =
    s.promoActive && s.promoPriceEur != null && s.promoPriceEur > 0 &&
    (!s.promoEndsAt || s.promoEndsAt.getTime() > now.getTime())
  if (promoLive && s.promoPriceEur! < standard) {
    priceEur = s.promoPriceEur!
    kind = 'promo'
    label = s.promoLabel || 'Promotion'
    promoEndsAt = s.promoEndsAt
  }

  let promoCode: string | null = null
  let codeError: string | null = null
  const code = (rawCode || '').trim().toUpperCase()
  if (code) {
    const pc = await prisma.promoCode.findUnique({ where: { code } })
    if (!pc || !pc.active) codeError = 'Invalid code'
    else if (pc.expiresAt && pc.expiresAt < now) codeError = 'This code has expired'
    else if (pc.maxUses != null && pc.uses >= pc.maxUses) codeError = 'This code has been fully used'
    else if (pc.priceEur <= priceEur) {
      priceEur = pc.priceEur
      kind = 'code'
      label = `Code ${pc.code}`
      promoCode = pc.code
      promoEndsAt = pc.expiresAt
    } else {
      // Kodi nuk jep çmim më të mirë se oferta aktuale — e mbajmë më të lirën.
      codeError = 'A better price is already applied'
    }
  }

  return { priceEur, standardPriceEur: standard, kind, label, promoCode, codeError, promoEndsAt }
}
