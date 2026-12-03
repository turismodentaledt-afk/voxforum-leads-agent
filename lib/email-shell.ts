import { esc } from './html'
import { BRAND } from './brand'
import { dict, fmt } from './i18n'
import type { Locale } from './geo'

// Pamja e përbashkët e email-eve: e pastër, me markë, me CTA të qartë. Stile inline (klientët e email-it s'mbështesin CSS të jashtëm).
export function shell(locale: Locale, bodyHtml: string, opts: { preheader?: string } = {}): string {
  const d = dict(locale)
  return `<!doctype html><html><body style="margin:0;background:#f4f5f7;padding:24px 12px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#101828;">
  ${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${esc(opts.preheader)}</div>` : ''}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
      <tr><td style="padding:0 4px 14px;font-weight:700;font-size:16px;color:#4f46e5;">${esc(BRAND)}</td></tr>
      <tr><td style="background:#ffffff;border:1px solid #e4e7ec;border-radius:14px;padding:26px 26px 22px;font-size:15px;line-height:1.55;">
        ${bodyHtml}
      </td></tr>
      <tr><td style="padding:14px 6px;font-size:12px;color:#98a2b3;">${esc(fmt(d.email.footerAuto, { brand: BRAND }))}</td></tr>
    </table>
  </td></tr></table></body></html>`
}

export const greet = (locale: Locale, name: string) => `<p style="margin:0 0 14px;">${esc(fmt(dict(locale).hi, { name }))}</p>`
export const p = (html: string, style = '') => `<p style="margin:0 0 14px;${style}">${html}</p>`

export function button(url: string, label: string): string {
  return `<p style="margin:18px 0 6px;"><a href="${esc(url)}" style="display:inline-block;background:#4f46e5;color:#ffffff;padding:11px 20px;border-radius:9px;text-decoration:none;font-weight:600;font-size:14px;">${esc(label)}</a></p>`
}

export const muted = (text: string) => `<p style="margin:14px 0 0;font-size:13px;color:#667085;">${esc(text)}</p>`
