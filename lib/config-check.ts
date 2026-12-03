import { getBillingSettings, billingSetupIssues } from './billing-settings'
import { getCardProvider } from './providers'

export interface ConfigIssue { level: 'error' | 'warn'; text: string }

// Checklist "gati për production?" — shfaqet te dashboard dhe te /api/health (vetëm numri).
export async function getConfigIssues(): Promise<ConfigIssue[]> {
  const issues: ConfigIssue[] = []
  const need = (name: string, why: string) => { if (!process.env[name]) issues.push({ level: 'error', text: `Missing ${name} — ${why}` }) }

  need('DATABASE_URL', 'database connection')
  need('APP_SECRET', 'signs login sessions and email links (use a long random string)')
  need('DASHBOARD_PASSWORD', 'admin login')
  need('CRON_SECRET', 'protects the daily cron endpoints')
  need('NEXT_PUBLIC_APP_URL', 'links in emails (e.g. https://your-domain.com)')
  need('GROQ_API_KEY', 'AI profile extraction and lead qualification')
  need('SERPAPI_KEY', 'company search')
  need('RESEND_API_KEY', 'sending emails')
  need('AGENT_EMAIL_FROM', 'sender address of emails (verified domain in Resend)')
  need('RESEND_WEBHOOK_SECRET', 'verifies inbound reply emails')
  need('RESEND_INBOUND_DOMAIN', 'reply routing for "contact them for me"')

  const app = process.env.NEXT_PUBLIC_APP_URL || ''
  if (app && !app.startsWith('https://') && process.env.NODE_ENV === 'production') issues.push({ level: 'error', text: 'NEXT_PUBLIC_APP_URL should start with https:// in production' })
  if (process.env.APP_SECRET && process.env.APP_SECRET.length < 24) issues.push({ level: 'warn', text: 'APP_SECRET is short — use at least 32 random characters' })

  const provider = (process.env.PAYMENT_PROVIDER || '').toLowerCase()
  if (provider === 'mock' && process.env.NODE_ENV === 'production') {
    issues.push({ level: process.env.ALLOW_MOCK_PAYMENTS === 'true' ? 'error' : 'warn', text: 'PAYMENT_PROVIDER=mock (test payments) — switch to "pok" before accepting real customers' })
  } else if (!getCardProvider()) {
    issues.push({ level: 'warn', text: provider === 'pok' ? 'PAYMENT_PROVIDER=pok but POK_* variables are incomplete' : 'Card payments are off (set PAYMENT_PROVIDER=pok). Only bank transfer is offered.' })
  }

  try {
    for (const b of billingSetupIssues(await getBillingSettings())) issues.push({ level: 'error', text: b })
  } catch {
    issues.push({ level: 'error', text: 'Billing tables missing — run schema-update.sql' })
  }
  return issues
}
