import { BRAND } from '@/lib/brand'

// TEMPLATE — jo këshillë ligjore. Duhet rishikuar nga një jurist para publikimit.
export default function Terms() {
  return (
    <main className="page">
      <div className="card stack">
        <h1 className="h1">Terms &amp; privacy — {BRAND}</h1>
        <p className="muted">Template — have it reviewed by a lawyer before launch and replace the bracketed parts.</p>
        <h2 className="h2">The service</h2>
        <p>{BRAND} searches public business information for companies that may need your service, ranks them with AI, and emails you up to 3 contacts per day for the period you paid for (12 months). Results are not guaranteed to turn into customers.</p>
        <h2 className="h2">Emails sent on your behalf</h2>
        <p>The agent only contacts a company when you press "Contact them for me" and approve the message text. Every message includes an opt-out link. Companies that opt out or decline are never contacted again by anyone using the service. You are responsible for the content you approve.</p>
        <h2 className="h2">Data</h2>
        <p>We store the description you provide, your contact details, the leads found for you and your feedback, to deliver the service and improve results for you. Company contact data comes from their public websites. You can ask for deletion of your account at any time by emailing [your support email].</p>
        <h2 className="h2">Payment</h2>
        <p>Payment is a single yearly fee, with no automatic renewal. We remind you before your access ends. [Refund policy: ...]</p>
        <h2 className="h2">Contact</h2>
        <p>[Company name, address, email]</p>
      </div>
    </main>
  )
}
