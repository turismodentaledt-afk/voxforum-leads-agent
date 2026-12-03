import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logAdminAction } from '@/lib/audit'

// PATCH: përditësim i pjesshëm — përfshin tani edhe fushat e Sponsor Engine
// (description, keywords, agentEnabled, etj.), jo vetëm active/contractEndsAt.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()

  const data: Record<string, unknown> = {}
  if (typeof body.active === 'boolean') data.active = body.active
  if (body.contractEndsAt) data.contractEndsAt = new Date(body.contractEndsAt)
  if (typeof body.hasLeadsIncluded === 'boolean') data.hasLeadsIncluded = body.hasLeadsIncluded
  if (typeof body.yearlyPriceEur === 'number') data.yearlyPriceEur = body.yearlyPriceEur
  if (typeof body.notes === 'string') data.notes = body.notes
  if (typeof body.website === 'string') data.website = body.website
  if (typeof body.description === 'string') data.description = body.description
  if (typeof body.industry === 'string') data.industry = body.industry
  if (Array.isArray(body.countries)) data.countries = body.countries
  if (Array.isArray(body.targetKeywords)) data.targetKeywords = body.targetKeywords
  if (Array.isArray(body.excludedKeywords)) data.excludedKeywords = body.excludedKeywords
  if (typeof body.agentEnabled === 'boolean') data.agentEnabled = body.agentEnabled
  if (typeof body.maxLeadsPerRun === 'number') data.maxLeadsPerRun = body.maxLeadsPerRun
  if (typeof body.maxEmailsPerDay === 'number') data.maxEmailsPerDay = body.maxEmailsPerDay
  if (typeof body.minConfidence === 'number') data.minConfidence = body.minConfidence

  const sponsor = await prisma.sponsorAccount.update({ where: { id }, data })

  await logAdminAction('sponsor_updated', `${sponsor.companyName} — ${Object.keys(data).join(', ')}`)

  return NextResponse.json({ ok: true, sponsor })
}

// DELETE: SHËNIM — Lead.sponsorId ka ON DELETE RESTRICT (siç u flagua te
// migrimi). Nëse sponsori ka leads ekzistuese, kjo DËSHTON me gabim DB —
// e QËLLIMSHME, mbron nga humbje aksidentale historie. Përdor
// PATCH{active:false} ("Çaktivizo") në vend të kësaj për sponsorë me leads.
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const sponsor = await prisma.sponsorAccount.delete({ where: { id } })
    await logAdminAction('sponsor_deleted', `${sponsor.companyName} (${sponsor.contactEmail})`)
    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Ky sponsor ka leads ekzistuese — s\'mund të fshihet. Përdor "Çaktivizo" në vend të kësaj.' },
      { status: 409 }
    )
  }
}
