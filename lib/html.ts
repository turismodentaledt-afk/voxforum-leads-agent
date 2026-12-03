// Escape për çdo vlerë që vjen nga jashtë (emra kompanish të skrapuara,
// tekst nga AI, emra përdoruesish) para se të futet në HTML email.
export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Lejon vetëm http(s) — mbron nga "javascript:" etj. në href.
export function safeHref(url: string): string {
  const u = String(url || '').trim()
  if (/^https?:\/\//i.test(u)) return esc(u)
  return esc(`https://${u.replace(/^\/+/, '')}`)
}
