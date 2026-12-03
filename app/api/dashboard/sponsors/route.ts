import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAdminAction } from '@/lib/audit'

export async function GET() {
  const sponsors = await prisma.sponsorAccount.findMany({ orderBy: { addedByAdminAt: 'desc' } })
  return NextResponse.json({ sponsors })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const {
    companyName, contactEmail, emailDomain, hasLeadsIncluded, yearlyPriceEur, contractEndsAt, notes,
    website, description, industry, countries, targetKeywords, excludedKeywords,
    agentEnabled, maxLeadsPerRun, maxEmailsPerDay, minConfidence,
  } = body

  if (!contractEndsAt) {
    return NextResponse.json({ error: "contractEndsAt is required — pa të, kontrata s'skadon vetë" }, { status: 400 })
  }
  if (!companyName || !contactEmail) {
    return NextResponse.json({ error: 'companyName dhe contactEmail janë të detyrueshme' }, { status: 400 })
  }

  const sponsor = await prisma.sponsorAccount.create({
    data: {
      companyName, contactEmail, emailDomain, hasLeadsIncluded, yearlyPriceEur,
      contractEndsAt: new Date(contractEndsAt), notes,
      website, description, industry,
      countries: parseMarkets(countries),
      targetKeywords: parseCsv(targetKeywords),
      excludedKeywords: parseCsv(excludedKeywords),
      agentEnabled: agentEnabled ?? true,
      maxLeadsPerRun: maxLeadsPerRun ?? 3,
      maxEmailsPerDay: maxEmailsPerDay ?? 1,
      minConfidence: minConfidence ?? 60,
    },
  })

  await logAdminAction('sponsor_added', `${companyName} (${contactEmail}) — ${yearlyPriceEur}€/vit`)

  return NextResponse.json({ ok: true, sponsor })
}

// Pranon si array ashtu edhe string "a, b, c" nga formulari HTML.
function parseCsv(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string') return value.split(',').map((s) => s.trim()).filter(Boolean)
  return []
}

// I VEÇANTË nga parseCsv: fusha "countries/markets" tani kërkon "Qytet,
// Vend" për çdo treg (njësoj si participants — kërkim i saktë në qytet
// specifik, jo në gjithë vendin). Presja PËRDORET BRENDA çdo hyrjeje
// ("Berlin, Germany"), prandaj ndarësi mes hyrjeve TË SHUMTA është ";", jo
// ",". Çdo element i array-t ruhet i plotë (p.sh. "Berlin, Germany") dhe
// përdoret drejtpërdrejt si "location" te kërkimi (shih sponsor-engine.ts).
function parseMarkets(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string') return value.split(';').map((s) => s.trim()).filter(Boolean)
  return []
}
