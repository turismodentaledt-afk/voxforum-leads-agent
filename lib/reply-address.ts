// Ndërton adresën reply-to specifike për një lead: lead-{leadId}@{domain
// inbound i Resend}. Çdo përgjigje arrin te webhook-u ynë, që e di saktësisht
// cilit lead i përket. FALLBACK I SIGURT: nëse RESEND_INBOUND_DOMAIN s'është
// konfiguruar, kthehet adresa e vërtetë e dërguesit (sjellja e vjetër).
export function buildReplyToAddress(leadId: string, fallbackEmail: string): string {
  const domain = process.env.RESEND_INBOUND_DOMAIN
  if (!domain) return fallbackEmail
  return `lead-${leadId}@${domain}`
}
