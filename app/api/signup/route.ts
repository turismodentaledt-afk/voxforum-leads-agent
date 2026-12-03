import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { extractServiceProfile } from '@/lib/groq'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { signCustomerSession, signVerifyToken } from '@/lib/auth-token'
import { hashPassword, passwordFingerprint, validatePassword } from '@/lib/password'
import { CUSTOMER_COOKIE, customerCookieOptions } from '@/lib/customer-auth'
import { resolvePrice } from '@/lib/pricing'
import { notifyAdmin } from '@/lib/notify'
import { sendVerifyEmailEmail } from '@/lib/resend'
import { getCountry, resolveLocation } from '@/lib/geo'

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(10, 'Password must be at least 10 characters.').max(200),
  phone: z.string().trim().max(40).optional().default(''),
  description: z.string().trim().min(40, 'Describe what you offer in at least a couple of sentences').max(3000),
  idealCustomer: z.string().trim().max(500).optional().default(''),
  countryCode: z.string().trim().length(2),
  city: z.string().trim().max(80).optional().default(''),
  industries: z.string().trim().max(600).optional().default(''),
  promoCode: z.string().trim().max(40).optional().default(''),
  accepted: z.literal(true, { errorMap: () => ({ message: 'You must accept the terms' }) }),
  hp: z.string().max(0).optional().default(''), // honeypot: njerëzit e lënë bosh
})

// Regjistrim direkt i klientit — pa VoxForum, pa transkript. Krijon llogari
// "pending_payment": agjenti NUK punon deri sa pagesa konfirmohet (kosto zero
// për regjistrime të pa-paguara). Kthen linkun drejt faqes së pagesës.
export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const rl = await checkRateLimit(`signup:${ip}`, 6, 60 * 60 * 1000)
  if (!rl.allowed) return NextResponse.json({ error: 'Too many attempts — please try again later.' }, { status: 429 })

  const parsed = schema.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Please check the form.' }, { status: 400 })
  }
  const d = parsed.data

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  const pwProblem = validatePassword(d.password, d.email)
  if (pwProblem) return NextResponse.json({ error: pwProblem }, { status: 400 })

  // Çdo email ekzistues (me ose pa fjalëkalim) -> asnjë rishkrim/rimarrje llogarie përmes formës publike.
  // Rruga e vetme është "Forgot password", që kalon nga posta e pronarit.
  const exists = await prisma.trialParticipant.findFirst({ where: { email: d.email }, select: { id: true } })
  if (exists) {
    return NextResponse.json(
      { error: 'An account with this email already exists. Please log in, or use "Forgot password" to set a password.', code: 'exists' },
      { status: 409 }
    )
  }

  // Profili: AI nxjerr përmbledhje + industri + klient ideal + lloje për t'u shmangur nga përshkrimi.
  let profile
  try {
    profile = await extractServiceProfile(d.description)
  } catch {
    return NextResponse.json({ error: 'We could not analyse your description right now. Please try again in a minute.' }, { status: 503 })
  }
  const userIndustries = d.industries ? d.industries.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15) : []
  const industries = userIndustries.length ? userIndustries : profile.targetIndustries
  if (industries.length === 0) {
    return NextResponse.json({ error: 'We could not tell who your customers are. Please add a sentence about the kind of companies you serve.' }, { status: 422 })
  }

  const country = getCountry(d.countryCode)
  if (!country) return NextResponse.json({ error: 'Please choose a country.' }, { status: 400 })
  const quote = await resolvePrice(d.promoCode)
  const loc = resolveLocation({ countryCode: country.code, city: d.city })
  const profileData = {
    rawTranscript: d.description,
    serviceSummary: profile.serviceSummary || d.description.slice(0, 160),
    targetIndustries: industries,
    idealCustomer: d.idealCustomer || profile.idealCustomer || null,
    avoidTypes: profile.avoidTypes,
    location: loc.searchName,
    countryCode: country.code,
    city: d.city || null,
    confirmedByUser: true,
  }

  const passwordHash = await hashPassword(d.password)
  const participantId = `d_${crypto.randomUUID()}`
  await prisma.trialParticipant.create({
    data: {
      participantId, discussionSlug: 'direct', source: 'direct', status: 'pending_payment',
      participantType: 'business', email: d.email, name: d.name, phone: d.phone || null,
      trialEndsAt: new Date(), signupPriceEur: quote.priceEur, promoCode: quote.promoCode,
      passwordHash, serviceProfile: { create: profileData },
    },
  })
  await notifyAdmin(participantId, 'signup', 'info', `🆕 Regjistrim i ri: ${d.name} (${d.email}) — pret pagesën €${quote.priceEur}.`)
  // Email verifikimi (jo bllokues për pagesën; shfaqet banner te llogaria derisa të konfirmohet).
  await sendVerifyEmailEmail({ to: d.email, name: d.name, locale: loc.locale, url: `${appUrl}/verify-email?t=${encodeURIComponent(await signVerifyToken(participantId, d.email))}` })

  // Hyn menjëherë (sesion) dhe vazhdon te pagesa.
  const res = NextResponse.json({ ok: true, redirect: `/renew${d.promoCode ? `?code=${encodeURIComponent(d.promoCode)}` : ''}` })
  res.cookies.set(CUSTOMER_COOKIE, await signCustomerSession(participantId, passwordFingerprint(passwordHash)), customerCookieOptions)
  return res
}
