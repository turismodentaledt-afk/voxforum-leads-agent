export const en = {
  langName: 'English',
  hi: 'Hi {name},',
  regards: 'Best regards,',
  month: { one: '{n} month', many: '{n} months' },
  day: { one: '{n} day', many: '{n} days' },
  open: 'Open my dashboard',
  email: {
    footerAuto: 'You are receiving this because you have an account with {brand}.',
    leads: {
      subject: { one: '{n} new contact for you', many: '{n} new contacts for you' },
      intro: 'Here are today’s companies that look like a genuine fit for your service:',
      why: 'Why this company', category: 'Category', match: '{n}% match', noContact: 'No direct contact found',
      contactBtn: 'Contact them for me', feedbackBtn: 'Give feedback', contact: 'Contact', email: 'Email', phone: 'Phone',
      note: 'Companies are chosen by AI from their own websites. If one is not a fit, tell us with “Give feedback” — the agent learns from it.',
      loginNote: 'You will be asked to log in.',
    },
    noResults: {
      subject: 'No new companies today',
      body: 'We went through all the companies we found for “{industry}” in {location} and nothing new fits today. Would you like to widen the area, add related categories or change the location?',
      btn: 'Update my search settings',
    },
    welcome: {
      subject: 'Welcome — set your password and search area',
      body: 'We understood your service as: {summary}. To start, set a password and tell us where to look for customers.',
      btn: 'Set my password',
    },
    activation: {
      subjectNew: 'Welcome to {brand} — your agent is now active', subjectRenewal: 'Renewal confirmed — active until {until}',
      bodyNew: 'Your payment is confirmed and your agent starts working tomorrow morning.',
      bodyRenewal: 'Thank you — your renewal is confirmed.',
      until: 'Your access is active until {until} (paid: €{amount}).',
      attached: 'Your payment receipt and the service agreement are attached to this email.',
      promise: 'Every day you will receive up to 3 companies that look like a genuine fit for your service, each with a short reason why.',
      loginNote: 'Log in any time with your email and password. Forgot it? Use “Forgot password” on the login page.',
    },
    reminder: {
      subjectOne: 'Your access ends tomorrow', subjectMany: 'Your access ends in {days}',
      body: 'Your {brand} access ends in {days}. So far you received {leads} contacts, of which {converted} became customers.',
      note: 'Renew now and the new period is added after your current one — you lose no days.',
      btn: 'Renew my plan',
    },
    expired: {
      subject: 'Your access has ended — pick up where you left off',
      body: 'Your access has ended and the agent has stopped searching. You received {leads} contacts ({converted} converted). Your leads and settings are saved.',
      btn: 'Reactivate my plan',
    },
    bank: {
      subject: 'Invoice {number} — payment details for {brand}',
      intro: 'Thank you for choosing {brand}. To start your {period} of service, please pay by bank transfer:',
      amount: 'Amount', reference: 'Payment reference (please include)', due: 'Due date', bank: 'Bank', account: 'IBAN / Account', swift: 'SWIFT/BIC', currency: 'Currency',
      noBank: 'Our bank details are in the attached invoice.',
      attachedNote: 'Attached you will find the invoice and the service agreement for your records. Your agent starts as soon as we confirm the payment — usually within one business day — and you will get a confirmation email.',
      questions: 'Questions? Just reply to this email.',
    },
    reset: {
      subjectReset: 'Reset your {brand} password', subjectInvite: 'Set your password — {brand}',
      bodyReset: 'We received a request to reset your password. This link works for 1 hour and only once:',
      bodyInvite: 'Your {brand} account is ready. Choose a password to log in:',
      btnReset: 'Reset password', btnInvite: 'Set my password',
      ignore: 'If you did not ask for this, ignore this email — your password stays the same.',
    },
    verify: { subject: 'Confirm your email — {brand}', body: 'Please confirm this is your email address:', btn: 'Confirm email' },
    student: { subject: '{n} new job matches for you', intro: 'Here are fresh postings that match your profile:', apply: 'Apply', posted: 'Posted {when}', untitled: 'Untitled position' },
    reply: {
      positive: 'Positive reply', neutral: 'Reply received', negative: 'Declined',
      from: 'From', company: 'Company', subject: 'Subject', canReply: 'You can reply directly to this email to answer {company}.',
    },
    testBanner: 'TEST MODE — this message would have gone to {to}',
  },
  outreach: {
    subject: 'Introduction: {sender}',
    footer: 'This message was sent on behalf of {sender} via {brand}. If you would rather not hear from us, opt out here and we will never contact you again:',
    optOutLink: 'opt out here',
    draftDefaultReason: 'Operates in “{industry}”',
  },
  pdf: {
    from: 'FROM', billTo: 'BILL TO', no: 'No.', issued: 'Issued', due: 'Due', paid: 'Paid', description: 'Description', net: 'Net', vat: 'VAT', total: 'Total',
    receiptTitle: 'Payment Receipt / Invoice', proformaTitle: 'Proforma Invoice', taxId: 'Tax ID', attn: 'Attn',
    service: '{brand} - {period} of service', servicePeriod: 'Service period: {from} to {to}', servicePeriodPending: 'Service period: {period}, starting when payment is confirmed',
    subtotal: 'Subtotal (net)', vatRate: 'VAT {rate}%', vatNA: 'VAT (not applicable)', totalDue: 'Total due', totalPaid: 'Total paid',
    bankTitle: 'Payment details (bank transfer)', iban: 'IBAN / Account', swift: 'SWIFT/BIC', currency: 'Currency', reference: 'Payment reference (required)', amount: 'Amount', dueDate: 'Due date',
    startsAfter: 'Your service starts once we confirm the payment, usually within one business day.',
    paidCard: 'Paid in full on {date} (card payment). Thank you.', paidBank: 'Paid in full on {date} (bank transfer). Thank you.', paidOther: 'Paid in full on {date}. Thank you.',
    fileInvoice: 'Invoice', fileReceipt: 'Receipt', fileAgreement: 'Agreement',
  },
  contract: {
    title: 'SERVICE AGREEMENT', ref: 'Ref.', provider: 'PROVIDER', client: 'CLIENT', issuedElectronically: 'Issued electronically',
    represented: 'Represented by {name}', accepted: 'Accepted electronically on {when} UTC', acceptedIp: ', IP {ip}', pending: 'Acceptance pending',
    defaultLaw: 'the laws of the Republic of Albania', companyName: '(company name)', address: '(address)',
    template: `## 1. Parties
This Service Agreement ("Agreement") is concluded on {{DATE}} in {{CITY}} between:
{{SELLER_NAME}}, {{SELLER_ADDRESS}}, Tax ID {{SELLER_TAXID}} ("Provider"), and
{{BUYER_NAME}}, {{BUYER_ADDRESS}}, Tax ID {{BUYER_TAXID}} ("Client").

## 2. Subject of the Agreement
The Provider grants the Client access to {{SERVICE}}: an automated service that, on each business day, identifies companies that may be interested in the Client's service, evaluates them with artificial intelligence, and delivers up to three qualified company contacts with a short reason for each. At the Client's explicit request and after the Client has reviewed the message, the Provider may send an introduction email to a selected company on the Client's behalf.

## 3. Term
The Agreement is valid for {{MONTHS}}, starting on the day the Provider confirms receipt of payment (invoice {{INVOICE_NUMBER}}). It does not renew automatically. The Provider will remind the Client before the term ends; the Client may renew by a new payment.

## 4. Fee and payment
The fee for the full term is {{PRICE}}, as stated on invoice {{INVOICE_NUMBER}}, payable in advance by card or by bank transfer to the account(s) shown on the invoice, using the invoice number as the payment reference. Access starts after payment is confirmed.

## 5. Provider obligations
The Provider will deliver the service with reasonable care and skill, keep the Client's information confidential, and process personal data only to deliver the service. The Provider does not guarantee that any contact will result in a sale, reply or contract; results depend on factors outside the Provider's control.

## 6. Client obligations
The Client will provide accurate information, use the service lawfully, and is solely responsible for the content of any message it approves to be sent. The Client will comply with applicable anti-spam, marketing and data-protection laws, and will respect any company's request not to be contacted.

## 7. Data protection
The Provider stores the Client's account data, the description of its business, the contacts found for it and its feedback in order to deliver and improve the service. Company contact data is collected from publicly available websites. On written request the Provider will delete the Client's account and associated data, except where retention is required by law (for example accounting records).

## 8. Liability
To the extent permitted by law, the Provider's total liability under this Agreement is limited to the fees paid by the Client for the current term, and the Provider is not liable for indirect or consequential loss, lost profit, or business outcomes.

## 9. Termination and refunds
Either party may terminate for material breach that remains uncured 14 days after written notice. Fees already paid for a started term are non-refundable except where required by law or where the Provider fails to provide the service.

## 10. Governing law
This Agreement is governed by {{LAW}}. The parties will first try to settle any dispute amicably; failing that, the competent courts of {{CITY}} have jurisdiction.

## 11. Electronic acceptance
The Client accepts this Agreement electronically by ticking the acceptance box when ordering. The recorded time and IP address of acceptance serve as the Client's signature.`,
  },
  ui: {
    nav: { leads: 'Leads', settings: 'Search settings', billing: 'Plan & billing', account: 'Account', logout: 'Log out' },
    leads: {
      title: 'Your leads', settingsBtn: 'Search settings', statLeads: 'Leads', statReplies: 'Positive replies', statConverted: 'Converted', statDays: 'Days remaining', statDone: 'Completed',
      empty: 'No leads yet — your first matches arrive after your search area is set and the agent runs.', contacted: 'Contacted', contactBtn: 'Contact them for me', feedbackBtn: 'Give feedback',
      positive: 'Positive reply', declined: 'Declined', replied: 'Replied', feedbackLabel: 'Feedback', noContact: 'No direct contact found', matchesTitle: 'Your matches',
      verify: 'Please confirm your email address ({email}).', resendVerify: 'Resend confirmation email',
      payToStart: 'Complete your payment to start your agent.', ended: 'Your access has ended — the agent is paused.', endsOn: 'Your access ends on {date} ({days} left).',
      pay: 'Pay & start', reactivate: 'Reactivate', renew: 'Renew', apply: 'Apply →', posted: 'Posted {when}', untitled: 'Untitled position', searching: 'No matches found yet — check back soon.',
      stopFound: '🎉 I found what I was looking for', stopMore: 'Stop — don’t send me more', stopThanks: '🎉 Glad you found something!', stopDone: 'Okay, we’ve stopped sending you new postings.',
    },
    setup: {
      title: 'Where and whom should we look for?', titleEdit: 'Change your search', intro: 'We understood your service as: {summary}. The more precise your ideal customer, the better the contacts.',
      country: 'Country', city: 'City', cityHint: 'Leave empty to search the main cities of the country.', pickCountry: 'Choose a country…',
      ideal: 'Ideal customer', idealHint: 'Describe who would buy your service (size, situation, need). The agent uses it to reject companies with no interest.',
      industries: 'Target industries', industriesHint: 'Comma-separated. Change them freely.', language: 'Language of emails and documents', languageAuto: 'Automatic (language of the search country: {lang})',
      save: 'Start searching', saveEdit: 'Save changes', doneTitle: 'Saved ✅', doneText: 'Searching starts tomorrow. You get up to 3 contacts per day — only companies with visible interest.',
    },
    account: {
      title: 'Account', profile: 'Profile', name: 'Name', email: 'Email', phone: 'Phone', since: 'Member since', verified: 'verified', notVerified: 'not verified', plan: 'Plan',
      active: 'Active', pending: 'Awaiting payment', expired: 'Expired', activeUntil: 'Active until', noEnd: 'No end date', price: 'Your price', perYear: '/ year', renewBtn: 'Renew / extend',
      payBtn: 'Pay & start', reactivateBtn: 'Reactivate', settingsBtn: 'Search settings', changePw: 'Change password', curPw: 'Current password', newPw: 'New password', repeatPw: 'Repeat new password',
      update: 'Update password', updated: 'Password updated. Other devices were logged out.', mismatch: 'New passwords do not match.',
      dataTitle: 'Data & deletion', dataText: 'You can ask us to delete your account and all stored data at any time.', dataEmail: 'Email {email} from your registered address.',
    },
    renew: {
      titleFirst: 'Complete your registration', titleExpired: 'Reactivate your agent', titleRenew: 'Renew your plan',
      subFirst: 'Your agent starts the morning after your payment is confirmed.', subExpired: 'Your access ended on {date}. Your leads and settings are saved.', subRenew: 'Your access runs until {date}. Renewing now adds the new period after that date — you lose no days.',
      paidNotice: 'Payment received — activating your account. This takes a few seconds; you will get a confirmation email.', looksFor: 'Your agent will look for:', in: 'in',
      noEnd: 'Your plan has no end date — nothing to pay.', invoices: 'Invoices & agreements', invoice: 'Invoice', receipt: 'Receipt', agreement: 'Agreement', awaiting: 'awaiting payment', paidBadge: 'paid',
      period: 'Period', year: '1 year', years: '{n} years', months: '{n} months', promo: 'Promo code', optional: 'optional', apply: 'Apply', codeApplied: 'Code applied',
      billingTitle: 'Billing details (for your invoice)', company: 'Company (optional)', taxId: 'Tax ID / NIPT (optional)', address: 'Address', addressPh: 'Street, city', country: 'Country',
      accept: 'I accept the service agreement for {period}. A copy for my chosen period is sent with my invoice.', payCard: 'Pay by card', payBank: 'Pay by bank transfer', redirecting: 'Redirecting…', preparing: 'Preparing your invoice…',
      errFields: 'Please fill in your billing address and country.', errAccept: 'Please accept the service agreement to continue.', errNet: 'Network error — please try again.', errGeneric: 'Something went wrong.',
      bankSent: 'We emailed the invoice and the service agreement to {email}.', bankReady: 'Your invoice and agreement are ready — download them below.', amount: 'Amount', reference: 'Reference (required)', due: 'Due',
      dlInvoice: 'Invoice (PDF)', dlAgreement: 'Agreement (PDF)', bankNote: 'Your agent starts as soon as we confirm the payment (usually within one business day). You will get a confirmation email.',
      bankLabel: 'Bank', holder: 'Account holder', onePayment: 'one payment for the chosen period. No automatic subscription.',
    },
    contact: {
      title: 'Let us reach out for you?', intro: 'We’ll draft a short introduction based on your service. You can read and edit it before anything is sent.', yourName: 'Your name or company', yourPhone: 'Your phone number',
      namePh: 'e.g. Acme Consulting, or Jane Smith', sigNote: 'We add these details as a signature so the company knows who to reach back to.', write: 'Write my message', review: 'Review and edit the message',
      sigHint: 'Your name and phone are added as a signature, plus a one-click opt-out link for the recipient.', back: 'Back', send: 'Send email', sending: 'Sending…', working: 'Working…',
      done: '✅ Done — we reached out on your behalf. You’ll be copied on any reply.', already: 'Already sent', alreadyText: 'We already reached out to {company} on your behalf.', noEmail: 'No email on file', noEmailText: 'We don’t have a contact email for this company yet.',
    },
    feedback: {
      title: 'How did it go?', converted: 'Converted', convertedD: 'This lead became a customer', relevant: 'Relevant', relevantD: 'Good match, still in conversation', noResponse: 'No response', noResponseD: 'Reached out, heard nothing back',
      notRelevant: 'Not relevant', notRelevantD: 'Wrong fit for my service', thanks: 'Thank you! Saved: {label}. This helps us find better matches next time.', error: 'Something went wrong — please try again.',
    },
  },
  unsub: { title: 'Opt out of future emails', text: 'Confirm and we will never contact this address again.', btn: 'Yes, opt me out', working: 'Working…', done: 'Done — you will not receive any more emails from us.', error: 'Something went wrong — please try again.', invalidTitle: 'Invalid link', invalidText: 'This opt-out link is not valid. Reply to the email and ask to be removed and we will do it manually.' },
  ai: {
    outreachSystem: 'Write a short, professional, non-pushy business introduction email in {lang}, from the sender to the receiving company. Base it ONLY on the given facts — do not invent facts about either side. Mention ONE specific, relevant reason for reaching out to THIS company (use "Why this company"). Keep it under 110 words. Do NOT include a sign-off/signature — it is appended separately.',
    followUpSystem: 'Write a very short, polite follow-up email in {lang} (max 60 words) to a company that has not replied to a first introduction. Reference the first email briefly, do not be pushy, offer an easy way to say no. Do NOT include a sign-off/signature.',
  },
}
export type Dict = typeof en
