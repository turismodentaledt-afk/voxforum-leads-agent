import { esc, safeHref } from './html'
import { BRAND } from './brand'
import { dict, fmt, plural, monthsText, daysText } from './i18n'
import type { Locale } from './geo'
import { deliver, ADMIN_EMAIL, type MailResult } from './mailer'
import { shell, greet, p, button, muted } from './email-shell'
import { loginUrl } from './urls'

// ============================================================================
// TË GJITHA EMAIL-ET E SISTEMIT — të lokalizuara (en/sq/de/it) sipas gjuhës së klientit, dhe të dërguara VETËM përmes
// portës lib/mailer.ts (TEST/LIVE/emergjencë zbatohen atje). Çdo funksion kthen MailResult (sent|redirected|blocked|failed).
// ============================================================================

// ---------------------------------------------------------------- lead-et e biznesit
export interface LeadEmailData {
  companyName: string
  website: string
  contactEmail?: string | null
  contactPhone?: string | null
  contactPersonName?: string | null
  industryMatched: string
  reasonMatched: string
  feedbackUrl: string
  agentContactUrl: string
  confidence?: number | null
}

function leadCardHtml(l: LeadEmailData, locale: Locale): string {
  const d = dict(locale).email.leads
  const badge = l.confidence != null
    ? `<span style="display:inline-block;margin-left:8px;padding:2px 9px;border-radius:999px;background:${l.confidence >= 80 ? '#dcfce7' : '#e0e7ff'};color:${l.confidence >= 80 ? '#166534' : '#3730a3'};font-size:12px;font-weight:600;">${esc(fmt(d.match, { n: l.confidence }))}</span>`
    : ''
  const contactLines = [
    l.contactPersonName ? `${esc(d.contact)}: ${esc(l.contactPersonName)}` : '',
    l.contactEmail ? `${esc(d.email)}: ${esc(l.contactEmail)}` : '',
    l.contactPhone ? `${esc(d.phone)}: ${esc(l.contactPhone)}` : '',
  ].filter(Boolean)
  return `<div style="border:1px solid #e4e7ec;border-radius:12px;padding:16px;margin:0 0 12px;">
    <div style="font-size:16px;"><strong>${esc(l.companyName)}</strong>${badge}</div>
    <a href="${safeHref(l.website)}" style="color:#4f46e5;font-size:14px;">${esc(l.website)}</a>
    <div style="margin:8px 0;font-size:14px;color:#344054;">${contactLines.length ? contactLines.join('<br/>') : `<span style="color:#98a2b3;">${esc(d.noContact)}</span>`}</div>
    <div style="background:#f6f8fa;border-radius:8px;padding:10px 12px;font-size:14px;color:#344054;">
      <div style="font-size:11px;color:#667085;text-transform:uppercase;letter-spacing:.05em;font-weight:600;">${esc(d.why)}</div>${esc(l.reasonMatched)}
    </div>
    <div style="font-size:12px;color:#98a2b3;margin-top:8px;">${esc(d.category)}: ${esc(l.industryMatched)}</div>
    <div style="margin-top:12px;">
      ${l.contactEmail ? `<a href="${esc(l.agentContactUrl)}" style="display:inline-block;background:#4f46e5;color:#fff;padding:8px 14px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;margin-right:10px;">${esc(d.contactBtn)}</a>` : ''}
      <a href="${esc(l.feedbackUrl)}" style="font-size:13px;color:#4f46e5;">${esc(d.feedbackBtn)}</a>
    </div></div>`
}

export function sendDailyLeadsEmail(a: { to: string; name: string; locale: Locale; leads: LeadEmailData[] }): Promise<MailResult> {
  const d = dict(a.locale).email.leads
  const subject = plural(d.subject, a.leads.length)
  return deliver({
    kind: 'bulk', to: a.to, subject,
    html: shell(a.locale,
      greet(a.locale, a.name) + p(esc(d.intro)) + a.leads.map((l) => leadCardHtml(l, a.locale)).join('') +
      button(loginUrl('/my-leads'), dict(a.locale).open) + muted(d.note) + muted(d.loginNote),
      { preheader: subject }),
  })
}

export function sendNoResultsEmail(a: { to: string; name: string; locale: Locale; industry: string; location: string }): Promise<MailResult> {
  const d = dict(a.locale).email.noResults
  return deliver({
    kind: 'bulk', to: a.to, subject: d.subject,
    html: shell(a.locale, greet(a.locale, a.name) + p(esc(fmt(d.body, { industry: a.industry, location: a.location }))) + button(loginUrl('/setup-location'), d.btn)),
  })
}

// VoxForum: pjesëmarrësi që hyri nga diskutimet — i dërgojmë linkun për të vendosur fjalëkalimin (jo hyrje direkte).
export function sendWelcomeEmail(a: { to: string; name: string; locale: Locale; summary: string; setPasswordUrl: string }): Promise<MailResult> {
  const d = dict(a.locale).email.welcome
  return deliver({
    kind: 'transactional', to: a.to, subject: d.subject,
    html: shell(a.locale, greet(a.locale, a.name) + p(esc(fmt(d.body, { summary: a.summary }))) + button(a.setPasswordUrl, d.btn)),
  })
}

// ---------------------------------------------------------------- pagesa dhe qasja
export function sendAccessActivatedEmail(a: {
  to: string; name: string; locale: Locale; periodEnd: Date; amountEur: number; renewal: boolean
  attachments?: { filename: string; content: string }[]
}): Promise<MailResult> {
  const d = dict(a.locale).email.activation
  const until = a.periodEnd.toISOString().slice(0, 10)
  const hasDocs = !!a.attachments?.length
  return deliver({
    kind: 'transactional', to: a.to,
    subject: fmt(a.renewal ? d.subjectRenewal : d.subjectNew, { brand: BRAND, until }),
    attachments: a.attachments,
    html: shell(a.locale,
      greet(a.locale, a.name) + p(esc(a.renewal ? d.bodyRenewal : d.bodyNew)) +
      p(`<strong>${esc(fmt(d.until, { until, amount: a.amountEur }))}</strong>`) +
      (hasDocs ? p(esc(d.attached)) : '') + p(esc(d.promise)) +
      button(loginUrl('/my-leads'), dict(a.locale).open) + muted(d.loginNote)),
  })
}

export function sendRenewalReminderEmail(a: {
  to: string; name: string; locale: Locale; daysLeft: number; stats: { totalLeads: number; converted: number }
}): Promise<MailResult> {
  const d = dict(a.locale).email.reminder
  const daysStr = daysText(a.locale, a.daysLeft)
  return deliver({
    kind: 'bulk', to: a.to,
    subject: a.daysLeft <= 1 ? d.subjectOne : fmt(d.subjectMany, { days: daysStr }),
    html: shell(a.locale,
      greet(a.locale, a.name) +
      p(esc(fmt(d.body, { brand: BRAND, days: daysStr, leads: a.stats.totalLeads, converted: a.stats.converted }))) +
      p(esc(d.note)) + button(loginUrl('/renew'), d.btn)),
  })
}

export function sendAccessExpiredEmail(a: {
  to: string; name: string; locale: Locale; stats: { totalLeads: number; converted: number }
}): Promise<MailResult> {
  const d = dict(a.locale).email.expired
  return deliver({
    kind: 'bulk', to: a.to, subject: d.subject,
    html: shell(a.locale, greet(a.locale, a.name) + p(esc(fmt(d.body, { leads: a.stats.totalLeads, converted: a.stats.converted }))) + button(loginUrl('/renew'), d.btn)),
  })
}

export function sendBankTransferEmail(a: {
  to: string; name: string; locale: Locale; invoiceNumber: string; amountText: string; dueDate: string; months: number
  banks: { bankName: string; accountHolder: string; iban: string; swift: string; currency: string }[]
  supportEmail: string; attachments: { filename: string; content: string }[]
}): Promise<MailResult> {
  const d = dict(a.locale).email.bank
  const banks = a.banks.length
    ? a.banks.map((b) => `<div style="border:1px solid #e4e7ec;border-radius:10px;padding:12px 14px;margin:8px 0;font-size:14px;">
        <strong>${esc(b.bankName || d.bank)}</strong>${b.accountHolder ? ` — ${esc(b.accountHolder)}` : ''}<br/>
        ${esc(d.account)}: <strong>${esc(b.iban)}</strong>${b.swift ? `<br/>${esc(d.swift)}: ${esc(b.swift)}` : ''}<br/>${esc(d.currency)}: ${esc(b.currency)}</div>`).join('')
    : p(esc(d.noBank))
  return deliver({
    kind: 'transactional', to: a.to, replyTo: a.supportEmail || undefined, attachments: a.attachments,
    subject: fmt(d.subject, { number: a.invoiceNumber, brand: BRAND }),
    html: shell(a.locale,
      greet(a.locale, a.name) + p(esc(fmt(d.intro, { brand: BRAND, period: monthsText(a.locale, a.months) }))) + banks +
      p(`<strong>${esc(d.amount)}:</strong> ${esc(a.amountText)}<br/><strong>${esc(d.reference)}:</strong> ${esc(a.invoiceNumber)}<br/><strong>${esc(d.due)}:</strong> ${esc(a.dueDate)}`) +
      p(esc(d.attachedNote)) + muted(d.questions)),
  })
}

// ---------------------------------------------------------------- llogaria (siguri)
export function sendPasswordResetEmail(a: { to: string; name: string; locale: Locale; url: string; invite?: boolean }): Promise<MailResult> {
  const d = dict(a.locale).email.reset
  return deliver({
    kind: 'security', to: a.to, subject: fmt(a.invite ? d.subjectInvite : d.subjectReset, { brand: BRAND }),
    html: shell(a.locale, greet(a.locale, a.name) + p(esc(fmt(a.invite ? d.bodyInvite : d.bodyReset, { brand: BRAND }))) + button(a.url, a.invite ? d.btnInvite : d.btnReset) + (a.invite ? '' : muted(d.ignore))),
  })
}

export function sendVerifyEmailEmail(a: { to: string; name: string; locale: Locale; url: string }): Promise<MailResult> {
  const d = dict(a.locale).email.verify
  return deliver({
    kind: 'security', to: a.to, subject: fmt(d.subject, { brand: BRAND }),
    html: shell(a.locale, greet(a.locale, a.name) + p(esc(d.body)) + button(a.url, d.btn)),
  })
}

// ---------------------------------------------------------------- studentët
export interface JobEmailData { jobTitle: string | null; companyName: string; website: string; jobPostedAt: string | null }

export function sendStudentJobsEmail(a: { to: string; name: string; locale: Locale; jobs: JobEmailData[] }): Promise<MailResult> {
  const d = dict(a.locale).email.student
  const cards = a.jobs.map((j) => `<div style="border:1px solid #e4e7ec;border-radius:12px;padding:14px;margin:0 0 10px;">
      <div style="font-weight:600;">${esc(j.jobTitle || d.untitled)}</div>
      <div style="color:#475467;margin-top:2px;">${esc(j.companyName)}</div>
      ${j.jobPostedAt ? `<div style="font-size:12px;color:#98a2b3;margin-top:4px;">${esc(fmt(d.posted, { when: j.jobPostedAt }))}</div>` : ''}
      <a href="${safeHref(j.website)}" style="display:inline-block;margin-top:8px;font-size:14px;font-weight:600;color:#4f46e5;">${esc(d.apply)} →</a></div>`).join('')
  return deliver({
    kind: 'bulk', to: a.to, subject: fmt(d.subject, { n: a.jobs.length }),
    html: shell(a.locale, greet(a.locale, a.name) + p(esc(d.intro)) + cards + button(loginUrl('/my-leads'), dict(a.locale).open)),
  })
}

// ---------------------------------------------------------------- drejt kompanive (palë e tretë)
export function sendOutreachEmail(a: {
  to: string; replyTo: string; subject: string; text: string; html: string; headers?: Record<string, string>; leadId?: string
}): Promise<MailResult> {
  return deliver({ kind: 'third_party', to: a.to, replyTo: a.replyTo, subject: a.subject, text: a.text, html: a.html, headers: a.headers, leadId: a.leadId })
}

export function sendFollowUpEmail(to: string, replyTo: string, subject: string, text: string, headers?: Record<string, string>, leadId?: string): Promise<MailResult> {
  return deliver({ kind: 'third_party', to, replyTo, subject, text, headers, leadId })
}

// Përgjigje hyrëse nga kompania -> te klienti (asnjë përmbajtje s'fshihet; vetëm etiketohet).
export function forwardReplyEmail(a: {
  to: string; locale: Locale; originalSender: string; companyName: string
  classification: 'positive' | 'neutral' | 'negative'; originalSubject: string; replyBodyText: string
}): Promise<MailResult> {
  const d = dict(a.locale).email.reply
  const label = a.classification === 'positive' ? `🎯 ${d.positive}` : a.classification === 'negative' ? `🚫 ${d.negative}` : `💬 ${d.neutral}`
  return deliver({
    kind: 'transactional', to: a.to, replyTo: a.originalSender, subject: `${label} — ${a.companyName}`,
    text: `${label}\n\n${d.from}: ${a.originalSender}\n${d.company}: ${a.companyName}\n${d.subject}: ${a.originalSubject}\n\n──────────────\n${a.replyBodyText}\n──────────────\n\n${fmt(d.canReply, { company: a.companyName })}`,
  })
}

// ---------------------------------------------------------------- sponsorët + admini (shqip/anglisht, brenda)
export interface SponsorLeadEmailData {
  companyName: string; website: string; contactEmail?: string | null; contactPhone?: string | null
  reasonMatched: string; confidence: number | null; agentContactUrl: string
}

export function sendSponsorLeadsEmail(to: string, companyName: string, leads: SponsorLeadEmailData[]): Promise<MailResult> {
  const cards = leads.map((l) => `<div style="border:1px solid #e4e7ec;border-radius:12px;padding:14px;margin:0 0 10px;">
      <strong>${esc(l.companyName)}</strong>${l.confidence != null ? ` <span style="color:#98a2b3;font-size:12px;">(${l.confidence}%)</span>` : ''}<br/>
      <a href="${safeHref(l.website)}" style="color:#4f46e5;">${esc(l.website)}</a><br/>
      ${l.contactEmail ? `Email: ${esc(l.contactEmail)}<br/>` : ''}${l.contactPhone ? `Phone: ${esc(l.contactPhone)}<br/>` : ''}
      <p style="color:#475467;font-size:14px;margin:8px 0;">${esc(l.reasonMatched)}</p>
      ${l.contactEmail ? `<a href="${esc(l.agentContactUrl)}" style="color:#4f46e5;font-weight:600;">Contact them for me</a>` : ''}</div>`).join('')
  return deliver({
    kind: 'bulk', to, subject: `${leads.length} new lead${leads.length > 1 ? 's' : ''} for ${companyName}`,
    html: shell('en', greet('en', companyName) + p(`Here are the companies found today for ${esc(companyName)}:`) + cards),
  })
}

export function sendAdminAlertEmail(subject: string, html: string): Promise<MailResult> {
  return deliver({ kind: 'admin', to: ADMIN_EMAIL(), subject, html: shell('sq', html) })
}

export function sendSponsorContractExpiredEmail(companyName: string, contactEmail: string): Promise<MailResult> {
  return sendAdminAlertEmail(
    `⚠️ Kontrata e sponsorit "${companyName}" skadoi`,
    p(`Kontrata e <strong>${esc(companyName)}</strong> (${esc(contactEmail)}) skadoi dhe sponsori u çaktivizua automatikisht.`) + p('Rinovoje nga dashboard-i nëse duhet të vazhdojë.')
  )
}
