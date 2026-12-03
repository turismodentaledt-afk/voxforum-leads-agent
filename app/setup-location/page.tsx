import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { requireCustomer } from '@/lib/customer-auth'
import { loadPortal } from '@/lib/portal'
import { COUNTRIES, LOCALES, getCountry, isLocale, resolveLocation } from '@/lib/geo'
import { fmt } from '@/lib/i18n'
import CustomerNav from '@/components/CustomerNav'

async function saveSearch(formData: FormData) {
  'use server'
  const who = await requireCustomer('/setup-location')
  const country = getCountry(String(formData.get('countryCode') || ''))
  if (!country) redirect('/setup-location')

  const city = String(formData.get('city') || '').trim().slice(0, 80)
  const industriesRaw = String(formData.get('industries') || '').trim().slice(0, 600)
  const idealCustomer = String(formData.get('idealCustomer') || '').trim().slice(0, 500)
  const langRaw = String(formData.get('locale') || 'auto')
  const industries = industriesRaw ? industriesRaw.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15) : undefined

  const loc = resolveLocation({ countryCode: country.code, city })
  await prisma.serviceProfile.update({
    where: { participantId: who.participantId },
    data: {
      countryCode: country.code,
      city: city || null,
      location: loc.searchName,
      confirmedByUser: true,
      industriesLocal: null as any, // cache-i i përkthimeve rillogaritet (vend/industri të reja)
      ...(industries ? { targetIndustries: industries } : {}),
      ...(idealCustomer ? { idealCustomer } : {}),
    },
  })
  // Gjuha: "auto" = sipas vendit të kërkimit; përndryshe zgjedhja e klientit.
  await prisma.trialParticipant.update({ where: { participantId: who.participantId }, data: { locale: isLocale(langRaw) ? langRaw : null } })
  redirect('/setup-location/done')
}

export default async function SetupPage() {
  const { participant: p, locale, ui } = await loadPortal('/setup-location')
  const S = ui.setup
  const profile = p.serviceProfile
  if (!profile) redirect('/my-leads')
  const loc = resolveLocation(profile)
  const isChanging = !!(profile.countryCode || profile.location)
  const autoLang = LOCALES.find((l) => l.code === loc.locale)?.label || 'English'

  return (
    <>
      <CustomerNav current="settings" name={p.name} locale={locale} />
      <main className="center-page" style={{ minHeight: 'calc(100vh - 56px)' }}>
        <div className="card" style={{ width: '100%', maxWidth: 580 }}>
          <h1 className="h1">{isChanging ? S.titleEdit : S.title}</h1>
          <p className="muted" style={{ marginBottom: 20 }}>{fmt(S.intro, { summary: profile.serviceSummary })}</p>
          <form action={saveSearch} className="stack">
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <label className="label grow">{S.country}
                <select className="select" name="countryCode" defaultValue={loc.countryCode || ''} required>
                  <option value="" disabled>{S.pickCountry}</option>
                  {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
              </label>
              <label className="label grow">{S.city}
                <input className="input" name="city" defaultValue={loc.city || ''} placeholder="Tirana, Berlin, Milan…" />
                <span className="hint">{S.cityHint}</span>
              </label>
            </div>
            <label className="label">{S.ideal}
              <textarea className="textarea" name="idealCustomer" defaultValue={profile.idealCustomer || ''} />
              <span className="hint">{S.idealHint}</span>
            </label>
            <label className="label">{S.industries}
              <input className="input" name="industries" defaultValue={profile.targetIndustries.join(', ')} />
              <span className="hint">{S.industriesHint}</span>
            </label>
            <label className="label">{S.language}
              <select className="select" name="locale" defaultValue={p.locale || 'auto'}>
                <option value="auto">{fmt(S.languageAuto, { lang: autoLang })}</option>
                {LOCALES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </label>
            <button className="btn btn-primary btn-block" type="submit">{isChanging ? S.saveEdit : S.save}</button>
          </form>
        </div>
      </main>
    </>
  )
}
