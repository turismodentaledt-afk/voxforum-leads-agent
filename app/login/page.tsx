import { redirect } from 'next/navigation'
import { BRAND } from '@/lib/brand'
import { resolveCustomer, safeNext } from '@/lib/customer-auth'
import { LoginForm } from '@/components/AuthForms'

export const dynamic = 'force-dynamic'

export default async function CustomerLogin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const target = safeNext(next)
  const who = await resolveCustomer()
  if (who) redirect(target)

  return (
    <main className="center-page">
      <div className="card card-narrow">
        <div className="brand" style={{ paddingLeft: 0 }}><div className="brand-mark">{BRAND[0]}</div><span>{BRAND}</span></div>
        <h1 className="h1">Welcome back</h1>
        <p className="muted" style={{ marginBottom: 18 }}>Log in to see your leads and manage your plan.</p>
        <LoginForm next={target} />
        <p className="muted" style={{ marginTop: 18, fontSize: 13, textAlign: 'center' }}>
          New here? <a href="/#start">Create an account</a>
        </p>
      </div>
    </main>
  )
}
