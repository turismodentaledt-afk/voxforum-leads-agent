import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getBillingSettings, parseAllowedMonths, parseBankAccounts } from '@/lib/billing-settings'
import { logAdminAction } from '@/lib/audit'

export async function GET() {
  return NextResponse.json({ settings: await getBillingSettings() })
}

export async function PUT(req: NextRequest) {
  const b = await req.json().catch(() => ({}))
  const vatRate = Math.round(Number(b.vatRate ?? 0))
  if (!(vatRate >= 0 && vatRate <= 30)) return NextResponse.json({ error: 'VAT rate must be between 0 and 30' }, { status: 400 })
  const dueDays = Math.round(Number(b.dueDays ?? 7))
  if (!(dueDays >= 1 && dueDays <= 90)) return NextResponse.json({ error: 'Due days must be between 1 and 90' }, { status: 400 })

  const data = {
    companyName: String(b.companyName || '').slice(0, 160),
    legalAddress: String(b.legalAddress || '').slice(0, 300),
    taxId: String(b.taxId || '').slice(0, 60),
    email: String(b.email || '').slice(0, 160),
    phone: String(b.phone || '').slice(0, 60),
    website: String(b.website || '').slice(0, 160),
    bankAccounts: parseBankAccounts(b.bankAccounts) as any,
    vatRate,
    pricesIncludeVat: b.pricesIncludeVat !== false,
    invoicePrefix: String(b.invoicePrefix || 'INV').replace(/[^A-Za-z0-9-]/g, '').slice(0, 10) || 'INV',
    invoiceTitle: String(b.invoiceTitle || 'Invoice').slice(0, 60),
    invoiceNotes: String(b.invoiceNotes || '').slice(0, 1200),
    allowedMonths: parseAllowedMonths(String(b.allowedMonths || '12')).join(','),
    dueDays,
    contractTemplate: String(b.contractTemplate || '').slice(0, 20000),
    governingLaw: String(b.governingLaw || '').slice(0, 200),
    contractCity: String(b.contractCity || '').slice(0, 80),
  }
  const settings = await prisma.billingSettings.upsert({ where: { id: 'singleton' }, create: { id: 'singleton', ...data }, update: data })
  await logAdminAction('billing_settings_updated', `${data.companyName || '(no name)'} · ${(data.bankAccounts as any[]).length} bank account(s) · months ${data.allowedMonths}`)
  return NextResponse.json({ settings })
}
