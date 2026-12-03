import { BRAND } from '@/lib/brand'
import { dict } from '@/lib/i18n'
import type { Locale } from '@/lib/geo'

export default function CustomerNav({ current, name, locale = 'en' }: { current: 'leads' | 'billing' | 'settings' | 'account'; name?: string; locale?: Locale }) {
  const N = dict(locale).ui.nav
  const items: { id: typeof current; label: string; href: string }[] = [
    { id: 'leads', label: N.leads, href: '/my-leads' },
    { id: 'settings', label: N.settings, href: '/setup-location' },
    { id: 'billing', label: N.billing, href: '/renew' },
    { id: 'account', label: N.account, href: '/account' },
  ]
  return (
    <header className="cnav">
      <div className="cnav-inner">
        <a className="brand" href="/my-leads" style={{ padding: 0, color: 'inherit', textDecoration: 'none' }}>
          <div className="brand-mark">{BRAND[0]}</div><span>{BRAND}</span>
        </a>
        <nav className="cnav-links">
          {items.map((i) => (
            <a key={i.id} href={i.href} className={`cnav-link ${current === i.id ? 'active' : ''}`}>{i.label}</a>
          ))}
        </nav>
        <div className="row">
          {name && <span className="faint hide-sm" style={{ fontSize: 12 }}>{name}</span>}
          <form action="/api/account/logout" method="POST"><button className="btn btn-sm" type="submit">{N.logout}</button></form>
        </div>
      </div>
    </header>
  )
}
