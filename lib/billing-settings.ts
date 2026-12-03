import { prisma } from './prisma'

export interface BankAccount {
  bankName: string
  accountHolder: string
  iban: string
  swift: string
  currency: string
}

export async function getBillingSettings() {
  return prisma.billingSettings.upsert({ where: { id: 'singleton' }, create: { id: 'singleton' }, update: {} })
}

export function parseBankAccounts(raw: unknown): BankAccount[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((a: any) => ({
      bankName: String(a?.bankName || '').slice(0, 120),
      accountHolder: String(a?.accountHolder || '').slice(0, 160),
      iban: String(a?.iban || '').replace(/\s+/g, ' ').trim().slice(0, 60),
      swift: String(a?.swift || '').trim().slice(0, 20),
      currency: String(a?.currency || 'EUR').trim().slice(0, 8),
    }))
    .filter((a) => a.iban)
}

// "6,12,24" -> [6,12,24] (unike, 1..60, të renditura). Default [12].
export function parseAllowedMonths(raw: string | null | undefined): number[] {
  const nums = Array.from(
    new Set(String(raw || '12').split(',').map((x) => Math.round(Number(x.trim()))).filter((n) => Number.isFinite(n) && n >= 1 && n <= 60))
  ).sort((a, b) => a - b)
  return nums.length ? nums : [12]
}

// Çfarë mungon para se të pranosh klientë realë (shfaqet si checklist te dashboard).
export function billingSetupIssues(s: Awaited<ReturnType<typeof getBillingSettings>>): string[] {
  const issues: string[] = []
  if (!s.companyName.trim()) issues.push('Billing: company name is missing')
  if (!s.legalAddress.trim()) issues.push('Billing: company address is missing')
  if (!s.taxId.trim()) issues.push('Billing: tax ID (NIPT/NUI) is missing')
  if (!s.email.trim()) issues.push('Billing: contact email is missing')
  if (parseBankAccounts(s.bankAccounts).length === 0) issues.push('Billing: no bank account added (needed for bank-transfer invoices)')
  return issues
}
