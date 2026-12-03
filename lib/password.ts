import { scrypt, randomBytes, timingSafeEqual } from 'crypto'

// Fjalëkalime me scrypt (Node, pa varësi të jashtme). Format: scrypt$N$salt$hash (base64url).
// KUJDES: përdoret vetëm në route handlers / server actions (Node runtime), jo në middleware.
const N = 16384, KEYLEN = 64

function derive(password: string, salt: Buffer, n: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, KEYLEN, { N: n, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key)))
  )
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt, N)
  return `scrypt$${N}$${salt.toString('base64url')}$${key.toString('base64url')}`
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  // Kur llogaria s'ekziston/s'ka fjalëkalim, bëj prapë një llogaritje (koha e njëjtë) — s'zbulohet ekzistenca e email-it.
  const parts = (stored || '').split('$')
  if (parts.length !== 4 || parts[0] !== 'scrypt') {
    await derive(password, Buffer.alloc(16), N)
    return false
  }
  const n = Number(parts[1])
  const salt = Buffer.from(parts[2], 'base64url')
  const expected = Buffer.from(parts[3], 'base64url')
  const key = await derive(password, salt, n)
  return key.length === expected.length && timingSafeEqual(key, expected)
}

// Gjurmë e shkurtër e hash-it (për të ndërprerë sesione/linqe reset pas ndryshimit të fjalëkalimit).
export function passwordFingerprint(hash: string | null | undefined): string {
  return hash ? hash.slice(-12) : 'none'
}

const COMMON = new Set([
  'password', 'password1', 'password123', '1234567890', '12345678910', 'qwertyuiop', 'iloveyou12', 'letmein123',
  'admin12345', 'welcome123', 'shqiperia1', 'tirana1234', '0123456789', 'abcdefghij', '1q2w3e4r5t',
])

export function validatePassword(password: string, email?: string): string | null {
  if (password.length < 10) return 'Password must be at least 10 characters.'
  if (password.length > 200) return 'Password is too long.'
  if (COMMON.has(password.toLowerCase())) return 'That password is too common.'
  if (email && password.toLowerCase().includes(email.split('@')[0].toLowerCase()) && email.split('@')[0].length >= 4)
    return 'Password must not contain your email name.'
  if (/^(.)\1+$/.test(password)) return 'Password is too simple.'
  return null
}
