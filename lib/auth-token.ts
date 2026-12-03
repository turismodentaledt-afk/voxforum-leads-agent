// ============================================================================
// TOKENA TË NËNSHKRUAR (HMAC-SHA256) — zëvendëson përdorimin e "participantId"
// si fjalëkalim në URL. participantId = userId i VoxForum, pra NUK është sekret;
// kushdo që e dinte mund të shihte lead-et ose të dërgonte email në emër të
// personit. Tani çdo link në email mbart një token që vetëm serveri mund ta
// krijojë, i lidhur me një qëllim të vetëm (kind):
//
//   l = një lead i vetëm        (feedback, "kontaktoje ti")
//   u = çregjistrim nga email   (unsubscribe — pa skadencë)
//   s = sesioni i dashboard-it  (cookie, shih middleware.ts)
//   c = sesioni i klientit      (cookie customer_session)
//   r = reset fjalëkalimi       (1 orë, njëpërdorimshëm)
//   v = verifikim emaili        (7 ditë)
//
// Përdor Web Crypto (crypto.subtle) që punon njëlloj në Node dhe në Edge
// (middleware-i ekzekutohet në Edge, ku moduli 'crypto' i Node nuk ekziston).
// ============================================================================

export type TokenKind = 'l' | 'u' | 's' | 'c' | 'r' | 'v' | 'm'

const enc = new TextEncoder()
const dec = new TextDecoder()

function getSecret(): string {
  const s = process.env.APP_SECRET || (process.env.DASHBOARD_PASSWORD ? `${process.env.DASHBOARD_PASSWORD}:voxforum-v1` : '')
  if (!s) throw new Error('APP_SECRET is not configured')
  return s
}

function b64urlEncode(bytes: Uint8Array): string {
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlDecode(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4))
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad)
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function hmac(data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(getSecret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)))
}

// Krahasim në kohë konstante — s'rrjedh informacion nga koha e përgjigjes.
export function safeEqual(a: string, b: string): boolean {
  const ab = enc.encode(a)
  const bb = enc.encode(b)
  let diff = ab.length ^ bb.length
  const len = Math.max(ab.length, bb.length)
  for (let i = 0; i < len; i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0)
  return diff === 0
}

// ttlSeconds = 0 -> pa skadencë.
export async function signToken(kind: TokenKind, value: string, ttlSeconds = 0): Promise<string> {
  const exp = ttlSeconds > 0 ? Math.floor(Date.now() / 1000) + ttlSeconds : 0
  const body = `${kind}.${b64urlEncode(enc.encode(value))}.${exp}`
  const sig = b64urlEncode(await hmac(body))
  return `${body}.${sig}`
}

export async function verifyToken(kind: TokenKind, token: string | null | undefined): Promise<string | null> {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 4) return null
  const [k, payload, expStr, sig] = parts
  if (k !== kind) return null
  try {
    const expected = b64urlEncode(await hmac(`${k}.${payload}.${expStr}`))
    if (!safeEqual(sig, expected)) return null
    const exp = Number(expStr)
    if (exp > 0 && exp < Math.floor(Date.now() / 1000)) return null
    return dec.decode(b64urlDecode(payload))
  } catch {
    return null
  }
}

const DAY = 86_400
export const signLeadToken = (leadId: string) => signToken('l', leadId, 400 * DAY)
export const verifyLeadToken = (t?: string | null) => verifyToken('l', t)
export const signUnsubscribeToken = (leadId: string) => signToken('u', leadId, 0)
export const verifyUnsubscribeToken = (t?: string | null) => verifyToken('u', t)
export const signSessionToken = () => signToken('s', 'admin', 30 * DAY)
export const verifySessionToken = (t?: string | null) => verifyToken('s', t)

// Sekreti i endpoint-eve /api/admin/* — krahasim në kohë konstante dhe
// refuzim i sigurt kur variabla s'është vendosur (më parë "" === "" kalonte).
export function isValidAdminSecret(header: string | null): boolean {
  const expected = process.env.ADMIN_DASHBOARD_SECRET || ''
  if (!expected || !header) return false
  return safeEqual(header, expected)
}


// ---- Llogari klienti ----
// "fp" = gjurmë e fjalëkalimit aktual: kur ndryshon fjalëkalimi, sesionet e vjetra dhe
// linqet e vjetra të reset-it bëhen automatikisht të pavlefshëm.
export const signCustomerSession = (participantId: string, fp: string) => signToken('c', `${participantId}|${fp}`, 30 * DAY)
export async function verifyCustomerSession(t?: string | null): Promise<{ participantId: string; fp: string } | null> {
  const v = await verifyToken('c', t)
  if (!v) return null
  const i = v.lastIndexOf('|')
  return i < 0 ? null : { participantId: v.slice(0, i), fp: v.slice(i + 1) }
}
export const signResetToken = (participantId: string, fp: string, ttlSeconds = 3600) => signToken('r', `${participantId}|${fp}`, ttlSeconds)
export async function verifyResetToken(t?: string | null): Promise<{ participantId: string; fp: string } | null> {
  const v = await verifyToken('r', t)
  if (!v) return null
  const i = v.lastIndexOf('|')
  return i < 0 ? null : { participantId: v.slice(0, i), fp: v.slice(i + 1) }
}
export const signVerifyToken = (participantId: string, email: string) => signToken('v', `${participantId}|${email}`, 7 * DAY)
export async function verifyVerifyToken(t?: string | null): Promise<{ participantId: string; email: string } | null> {
  const v = await verifyToken('v', t)
  if (!v) return null
  const i = v.indexOf('|')
  return i < 0 ? null : { participantId: v.slice(0, i), email: v.slice(i + 1) }
}

// Faqja e pagesës "mock" (vetëm për testim): token 1 orë, i lidhur me një faturë.
export const signMockPayToken = (invoiceId: string) => signToken('m', invoiceId, 3600)
export const verifyMockPayToken = (t?: string | null) => verifyToken('m', t)
