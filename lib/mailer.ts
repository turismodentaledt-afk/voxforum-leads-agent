import { Resend } from 'resend'
import { getAgentSettings, type Flags } from './agent-settings'
import { isSuppressed } from './suppression'
import { logEmail } from './email-log'
import { dict, fmt } from './i18n'
import { esc } from './html'

// ============================================================================
// PORTA E VETME E EMAIL-EVE. Asnjë pjesë e aplikacionit s'dërgon më me resend.emails.send direkt.
// Këtu zbatohen, në një vend, modalitetet TEST/LIVE dhe butonat e emergjencës — prandaj s'ka rrugë anash.
//
//  Lloji (kind)    LIVE            TEST                                   ndalo-email-et
//  security        dërgo           dërgo (te vetë përdoruesi)             dërgo (reset/verifikim)
//  transactional   dërgo           dërgo (veprim i përdoruesit/adminit)   BLLOKO
//  bulk            dërgo           RIDRIJTO te testModeEmail              BLLOKO
//  third_party     dërgo*          RIDRIJTO te testModeEmail              BLLOKO
//  admin           dërgo           dërgo (te admini)                      dërgo
//  * kontrollohet lista e bllokimit (çregjistrimet) — adresa e çregjistruar nuk merr kurrë email.
// ============================================================================

export type MailKind = 'security' | 'transactional' | 'bulk' | 'third_party' | 'admin'

export type DeliveryPlan =
  | { action: 'send'; to: string }
  | { action: 'redirect'; to: string; original: string }
  | { action: 'block'; reason: string }

export function planDelivery(s: Flags, kind: MailKind, to: string, adminEmail = ''): DeliveryPlan {
  if (kind === 'admin' || kind === 'security') return { action: 'send', to }
  if (s.stopAllEmails) return { action: 'block', reason: 'Email-et janë të ndalura (butoni i emergjencës)' }
  if (kind === 'transactional') return { action: 'send', to }
  // bulk / third_party
  if (s.testMode) {
    const inbox = s.testModeEmail || adminEmail
    if (!inbox) return { action: 'block', reason: 'Modaliteti TEST është aktiv por s’ka email testi të vendosur' }
    return { action: 'redirect', to: inbox, original: to }
  }
  return { action: 'send', to }
}

export interface MailInput {
  kind: MailKind
  to: string
  subject: string
  html?: string
  text?: string
  replyTo?: string
  headers?: Record<string, string>
  attachments?: { filename: string; content: string }[]
  leadId?: string | null
}

export interface MailResult {
  status: 'sent' | 'redirected' | 'blocked' | 'failed'
  deliveredTo?: string
  reason?: string
}

let client: Resend | null = null
const getClient = () => (client ??= new Resend(process.env.RESEND_API_KEY))
export const FROM = () => process.env.AGENT_EMAIL_FROM || ''
export const ADMIN_EMAIL = () => process.env.ADMIN_NOTIFICATION_EMAIL || FROM()

export async function deliver(input: MailInput): Promise<MailResult> {
  const settings = await getAgentSettings()
  const plan = planDelivery(settings, input.kind, input.to, ADMIN_EMAIL())

  const log = (status: 'sent' | 'failed', recipient: string, error?: string) =>
    logEmail({ leadId: input.leadId ?? null, recipient, subject: input.subject, status, error }).catch(() => null)

  if (plan.action === 'block') {
    await log('failed', input.to, `blocked: ${plan.reason}`)
    return { status: 'blocked', reason: plan.reason }
  }
  if (input.kind === 'third_party' && (await isSuppressed(input.to))) {
    await log('failed', input.to, 'blocked: address opted out (suppression list)')
    return { status: 'blocked', reason: 'Adresa ka kërkuar çregjistrim — nuk kontaktohet më' }
  }
  if (!process.env.RESEND_API_KEY || !FROM()) {
    await log('failed', plan.to, 'email not configured (RESEND_API_KEY / AGENT_EMAIL_FROM)')
    return { status: 'failed', reason: 'Email-i nuk është konfiguruar (RESEND_API_KEY / AGENT_EMAIL_FROM)' }
  }

  let { subject, html, text } = input
  if (plan.action === 'redirect') {
    const banner = fmt(dict('sq').email.testBanner, { to: plan.original })
    subject = `🧪 [TEST → ${plan.original}] ${subject}`
    if (html) html = `<div style="background:#fff7ed;border:1px solid #fdba74;color:#9a3412;padding:10px 12px;border-radius:8px;font:13px system-ui;margin-bottom:14px;">${esc(banner)}</div>${html}`
    if (text) text = `[${banner}]\n\n${text}`
  }

  try {
    const res: any = await getClient().emails.send({
      from: FROM(), to: plan.to, subject,
      ...(html ? { html } : {}), ...(text ? { text } : {}),
      ...(input.replyTo ? { replyTo: input.replyTo } : {}),
      ...(input.headers ? { headers: input.headers } : {}),
      ...(input.attachments?.length ? { attachments: input.attachments } : {}),
    } as any)
    if (res?.error) throw new Error(res.error.message || String(res.error))
    await log('sent', plan.to)
    return { status: plan.action === 'redirect' ? 'redirected' : 'sent', deliveredTo: plan.to }
  } catch (err: any) {
    const msg = String(err?.message || err)
    await log('failed', plan.to, msg)
    return { status: 'failed', reason: msg }
  }
}

export const delivered = (r: MailResult) => r.status === 'sent' || r.status === 'redirected'
