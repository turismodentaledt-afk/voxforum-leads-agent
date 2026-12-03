import { ForgotForm } from '@/components/AuthForms'

export default function ForgotPassword() {
  return (
    <main className="center-page">
      <div className="card card-narrow">
        <h1 className="h1">Reset your password</h1>
        <p className="muted" style={{ marginBottom: 18 }}>Enter your email and we will send you a link to choose a new password.</p>
        <ForgotForm />
        <p style={{ marginTop: 16, fontSize: 13, textAlign: 'center' }}><a href="/login">Back to log in</a></p>
      </div>
    </main>
  )
}
