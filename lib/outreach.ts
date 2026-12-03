import { signUnsubscribeToken } from './auth-token'
import { esc } from './html'
import { BRAND } from './brand'
import { dict, fmt } from './i18n'
import type { Locale } from './geo'
import { appUrl } from './urls'

// Element i detyrueshëm i çdo email-i drejt një pale të tretë (kompani që nuk na ka kërkuar gjë): çregjistrim i qartë me 1 klik +
// header-at standarde List-Unsubscribe (RFC 8058). Teksti është në gjuhën e kompanisë marrëse (= gjuha e vendit të kërkimit).
export async function buildOutreachCompliance(leadId: string, senderName: string, locale: Locale = 'en') {
  const O = dict(locale).outreach
  const token = await signUnsubscribeToken(leadId)
  const pageUrl = `${appUrl()}/unsubscribe?t=${token}`
  const oneClickUrl = `${appUrl()}/api/unsubscribe?t=${token}`
  const sentence = fmt(O.footer, { sender: senderName, brand: BRAND })

  const textFooter = `\n\n--\n${sentence} ${pageUrl}`
  const htmlFooter =
    `<hr style="border:none;border-top:1px solid #e5e5e5;margin:20px 0 10px;"/>` +
    `<p style="font-size:12px;color:#888;">${esc(sentence)} <a href="${esc(pageUrl)}">${esc(O.optOutLink)}</a></p>`

  const headers = { 'List-Unsubscribe': `<${oneClickUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
  return { textFooter, htmlFooter, headers }
}
