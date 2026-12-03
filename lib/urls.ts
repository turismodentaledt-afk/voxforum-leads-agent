export const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/$/, '')

// Linku që hap faqen e hyrjes dhe pas hyrjes çon te "next". NUK hap kurrë të dhëna pa login.
export const loginUrl = (next = '/my-leads') => `${appUrl()}/login?next=${encodeURIComponent(next)}`
