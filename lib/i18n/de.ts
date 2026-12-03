import type { Dict } from './en'

export const de: Dict = {
  langName: 'German (Deutsch)',
  hi: 'Guten Tag {name},',
  regards: 'Mit freundlichen Grüßen,',
  month: { one: '{n} Monat', many: '{n} Monate' },
  day: { one: '{n} Tag', many: '{n} Tage' },
  open: 'Mein Dashboard öffnen',
  email: {
    footerAuto: 'Sie erhalten diese Nachricht, weil Sie ein Konto bei {brand} haben.',
    leads: {
      subject: { one: '{n} neuer Kontakt für Sie', many: '{n} neue Kontakte für Sie' },
      intro: 'Diese Unternehmen von heute passen nach unserer Analyse gut zu Ihrer Leistung:',
      why: 'Warum dieses Unternehmen', category: 'Kategorie', match: '{n} % Übereinstimmung', noContact: 'Kein direkter Kontakt gefunden',
      contactBtn: 'Für mich kontaktieren', feedbackBtn: 'Feedback geben', contact: 'Kontakt', email: 'E-Mail', phone: 'Telefon',
      note: 'Die Unternehmen werden von der KI anhand ihrer eigenen Websites ausgewählt. Passt eines nicht, sagen Sie es uns über „Feedback geben“ – der Agent lernt daraus.',
      loginNote: 'Sie müssen sich dafür anmelden.',
    },
    noResults: {
      subject: 'Heute keine neuen Unternehmen',
      body: 'Wir haben alle gefundenen Unternehmen für „{industry}“ in {location} geprüft; heute passt nichts Neues. Möchten Sie das Gebiet erweitern, verwandte Kategorien hinzufügen oder den Standort ändern?',
      btn: 'Sucheinstellungen ändern',
    },
    welcome: {
      subject: 'Willkommen – Passwort und Suchgebiet festlegen',
      body: 'Wir haben Ihre Leistung so verstanden: {summary}. Legen Sie zum Start ein Passwort fest und sagen Sie uns, wo wir nach Kunden suchen sollen.',
      btn: 'Passwort festlegen',
    },
    activation: {
      subjectNew: 'Willkommen bei {brand} – Ihr Agent ist jetzt aktiv', subjectRenewal: 'Verlängerung bestätigt – aktiv bis {until}',
      bodyNew: 'Ihre Zahlung ist bestätigt und Ihr Agent beginnt morgen früh mit der Arbeit.',
      bodyRenewal: 'Vielen Dank – Ihre Verlängerung ist bestätigt.',
      until: 'Ihr Zugang ist aktiv bis {until} (bezahlt: {amount} €).',
      attached: 'Zahlungsbeleg und Dienstleistungsvertrag sind dieser E-Mail beigefügt.',
      promise: 'Jeden Tag erhalten Sie bis zu 3 Unternehmen, die gut zu Ihrer Leistung passen – jeweils mit einer kurzen Begründung.',
      loginNote: 'Sie können sich jederzeit mit E-Mail und Passwort anmelden. Vergessen? Nutzen Sie „Passwort vergessen“ auf der Anmeldeseite.',
    },
    reminder: {
      subjectOne: 'Ihr Zugang endet morgen', subjectMany: 'Ihr Zugang endet in {days}',
      body: 'Ihr {brand}-Zugang endet in {days}. Bisher haben Sie {leads} Kontakte erhalten, davon wurden {converted} zu Kunden.',
      note: 'Verlängern Sie jetzt – der neue Zeitraum wird an den aktuellen angehängt, Sie verlieren keinen Tag.',
      btn: 'Tarif verlängern',
    },
    expired: {
      subject: 'Ihr Zugang ist abgelaufen – machen Sie dort weiter, wo Sie aufgehört haben',
      body: 'Ihr Zugang ist abgelaufen und der Agent hat die Suche eingestellt. Sie haben {leads} Kontakte erhalten ({converted} konvertiert). Ihre Kontakte und Einstellungen sind gespeichert.',
      btn: 'Tarif reaktivieren',
    },
    bank: {
      subject: 'Rechnung {number} – Zahlungsdaten für {brand}',
      intro: 'Vielen Dank, dass Sie sich für {brand} entschieden haben. Um Ihren Service für {period} zu starten, überweisen Sie bitte per Banküberweisung:',
      amount: 'Betrag', reference: 'Verwendungszweck (bitte angeben)', due: 'Fällig am', bank: 'Bank', account: 'IBAN / Konto', swift: 'SWIFT/BIC', currency: 'Währung',
      noBank: 'Unsere Bankverbindung finden Sie in der beigefügten Rechnung.',
      attachedNote: 'Im Anhang finden Sie die Rechnung und den Dienstleistungsvertrag für Ihre Unterlagen. Ihr Agent startet, sobald wir die Zahlung bestätigt haben – in der Regel innerhalb eines Werktags – und Sie erhalten eine Bestätigungs-E-Mail.',
      questions: 'Fragen? Antworten Sie einfach auf diese E-Mail.',
    },
    reset: {
      subjectReset: 'Passwort für {brand} zurücksetzen', subjectInvite: 'Passwort festlegen – {brand}',
      bodyReset: 'Wir haben eine Anfrage zum Zurücksetzen Ihres Passworts erhalten. Dieser Link gilt 1 Stunde und nur einmal:',
      bodyInvite: 'Ihr {brand}-Konto ist bereit. Wählen Sie ein Passwort, um sich anzumelden:',
      btnReset: 'Passwort zurücksetzen', btnInvite: 'Passwort festlegen',
      ignore: 'Wenn Sie das nicht angefordert haben, ignorieren Sie diese E-Mail – Ihr Passwort bleibt unverändert.',
    },
    verify: { subject: 'E-Mail bestätigen – {brand}', body: 'Bitte bestätigen Sie, dass dies Ihre E-Mail-Adresse ist:', btn: 'E-Mail bestätigen' },
    student: { subject: '{n} neue Stellenangebote für Sie', intro: 'Diese aktuellen Anzeigen passen zu Ihrem Profil:', apply: 'Bewerben', posted: 'Veröffentlicht {when}', untitled: 'Stelle ohne Titel' },
    reply: {
      positive: 'Positive Antwort', neutral: 'Antwort erhalten', negative: 'Absage',
      from: 'Von', company: 'Unternehmen', subject: 'Betreff', canReply: 'Sie können direkt auf diese E-Mail antworten, um {company} zu antworten.',
    },
    testBanner: 'TESTMODUS – diese Nachricht wäre an {to} gegangen',
  },
  outreach: {
    subject: 'Vorstellung: {sender}',
    footer: 'Diese Nachricht wurde im Auftrag von {sender} über {brand} versendet. Wenn Sie keine weiteren Nachrichten wünschen, melden Sie sich hier ab und wir kontaktieren Sie nie wieder:',
    optOutLink: 'hier abmelden',
    draftDefaultReason: 'Tätig im Bereich „{industry}“',
  },
  pdf: {
    from: 'VON', billTo: 'RECHNUNGSEMPFÄNGER', no: 'Nr.', issued: 'Ausgestellt', due: 'Fällig', paid: 'Bezahlt', description: 'Beschreibung', net: 'Netto', vat: 'MwSt.', total: 'Gesamt',
    receiptTitle: 'Zahlungsbeleg / Rechnung', proformaTitle: 'Proforma-Rechnung', taxId: 'Steuernr.', attn: 'z. Hd.',
    service: '{brand} - Service für {period}', servicePeriod: 'Leistungszeitraum: {from} bis {to}', servicePeriodPending: 'Leistungszeitraum: {period}, beginnend mit Zahlungsbestätigung',
    subtotal: 'Zwischensumme (netto)', vatRate: 'MwSt. {rate} %', vatNA: 'MwSt. (nicht anwendbar)', totalDue: 'Zu zahlender Betrag', totalPaid: 'Gezahlter Betrag',
    bankTitle: 'Zahlungsdaten (Banküberweisung)', iban: 'IBAN / Konto', swift: 'SWIFT/BIC', currency: 'Währung', reference: 'Verwendungszweck (erforderlich)', amount: 'Betrag', dueDate: 'Fälligkeitsdatum',
    startsAfter: 'Ihr Service beginnt, sobald wir die Zahlung bestätigt haben, in der Regel innerhalb eines Werktags.',
    paidCard: 'Am {date} vollständig bezahlt (Kartenzahlung). Vielen Dank.', paidBank: 'Am {date} vollständig bezahlt (Banküberweisung). Vielen Dank.', paidOther: 'Am {date} vollständig bezahlt. Vielen Dank.',
    fileInvoice: 'Rechnung', fileReceipt: 'Beleg', fileAgreement: 'Vertrag',
  },
  contract: {
    title: 'DIENSTLEISTUNGSVERTRAG', ref: 'Ref.', provider: 'ANBIETER', client: 'KUNDE', issuedElectronically: 'Elektronisch ausgestellt',
    represented: 'Vertreten durch {name}', accepted: 'Elektronisch akzeptiert am {when} UTC', acceptedIp: ', IP {ip}', pending: 'Zustimmung ausstehend',
    defaultLaw: 'das Recht der Republik Albanien', companyName: '(Firmenname)', address: '(Adresse)',
    template: `## 1. Vertragsparteien
Dieser Dienstleistungsvertrag („Vertrag“) wird am {{DATE}} in {{CITY}} geschlossen zwischen:
{{SELLER_NAME}}, {{SELLER_ADDRESS}}, Steuernr. {{SELLER_TAXID}} („Anbieter“), und
{{BUYER_NAME}}, {{BUYER_ADDRESS}}, Steuernr. {{BUYER_TAXID}} („Kunde“).

## 2. Vertragsgegenstand
Der Anbieter gewährt dem Kunden Zugang zu {{SERVICE}}: einem automatisierten Dienst, der an jedem Werktag Unternehmen identifiziert, die sich für die Leistung des Kunden interessieren könnten, diese mit künstlicher Intelligenz bewertet und bis zu drei qualifizierte Unternehmenskontakte mit einer kurzen Begründung liefert. Auf ausdrücklichen Wunsch des Kunden und nach dessen Prüfung der Nachricht kann der Anbieter im Namen des Kunden eine Vorstellungs-E-Mail an ein ausgewähltes Unternehmen senden.

## 3. Laufzeit
Der Vertrag gilt für {{MONTHS}} ab dem Tag, an dem der Anbieter den Zahlungseingang bestätigt (Rechnung {{INVOICE_NUMBER}}). Er verlängert sich nicht automatisch. Der Anbieter erinnert den Kunden vor Laufzeitende; der Kunde kann durch erneute Zahlung verlängern.

## 4. Vergütung und Zahlung
Die Vergütung für die gesamte Laufzeit beträgt {{PRICE}} gemäß Rechnung {{INVOICE_NUMBER}}, im Voraus zahlbar per Karte oder Banküberweisung auf das/die in der Rechnung genannte(n) Konto/Konten, unter Angabe der Rechnungsnummer als Verwendungszweck. Der Zugang beginnt nach Bestätigung der Zahlung.

## 5. Pflichten des Anbieters
Der Anbieter erbringt die Leistung mit angemessener Sorgfalt und Sachkunde, behandelt die Informationen des Kunden vertraulich und verarbeitet personenbezogene Daten nur zur Leistungserbringung. Der Anbieter garantiert nicht, dass ein Kontakt zu Verkauf, Antwort oder Vertrag führt; Ergebnisse hängen von Faktoren ab, die außerhalb seiner Kontrolle liegen.

## 6. Pflichten des Kunden
Der Kunde macht wahrheitsgemäße Angaben, nutzt den Dienst rechtmäßig und ist allein verantwortlich für den Inhalt jeder Nachricht, deren Versand er freigibt. Der Kunde beachtet die geltenden Vorschriften zu Werbung, unerwünschten Nachrichten und Datenschutz sowie den Wunsch jedes Unternehmens, nicht kontaktiert zu werden.

## 7. Datenschutz
Der Anbieter speichert die Kontodaten des Kunden, die Beschreibung seines Geschäfts, die für ihn gefundenen Kontakte und sein Feedback, um den Dienst zu erbringen und zu verbessern. Kontaktdaten von Unternehmen werden von öffentlich zugänglichen Websites erhoben. Auf schriftliche Anfrage löscht der Anbieter das Konto des Kunden und die zugehörigen Daten, sofern keine gesetzliche Aufbewahrungspflicht besteht (z. B. Buchhaltungsunterlagen).

## 8. Haftung
Soweit gesetzlich zulässig, ist die Gesamthaftung des Anbieters aus diesem Vertrag auf die vom Kunden für die laufende Laufzeit gezahlte Vergütung begrenzt; der Anbieter haftet nicht für mittelbare Schäden, Folgeschäden, entgangenen Gewinn oder geschäftliche Ergebnisse.

## 9. Kündigung und Erstattung
Jede Partei kann bei einem wesentlichen Verstoß kündigen, der 14 Tage nach schriftlicher Mitteilung nicht behoben ist. Für eine begonnene Laufzeit bereits gezahlte Beträge werden nicht erstattet, außer wenn dies gesetzlich vorgeschrieben ist oder der Anbieter die Leistung nicht erbringt.

## 10. Anwendbares Recht
Dieser Vertrag unterliegt {{LAW}}. Die Parteien versuchen zunächst, Streitigkeiten einvernehmlich zu lösen; andernfalls sind die zuständigen Gerichte in {{CITY}} zuständig.

## 11. Elektronische Zustimmung
Der Kunde akzeptiert diesen Vertrag elektronisch, indem er bei der Bestellung das Zustimmungsfeld anklickt. Zeitpunkt und IP-Adresse der Zustimmung gelten als Unterschrift des Kunden.`,
  },
  ui: {
    nav: { leads: 'Kontakte', settings: 'Sucheinstellungen', billing: 'Tarif & Zahlung', account: 'Konto', logout: 'Abmelden' },
    leads: {
      title: 'Ihre Kontakte', settingsBtn: 'Sucheinstellungen', statLeads: 'Kontakte', statReplies: 'Positive Antworten', statConverted: 'Konvertiert', statDays: 'Verbleibende Tage', statDone: 'Abgeschlossen',
      empty: 'Noch keine Kontakte – die ersten kommen, sobald Ihr Suchgebiet festgelegt ist und der Agent läuft.', contacted: 'Kontaktiert', contactBtn: 'Für mich kontaktieren', feedbackBtn: 'Feedback geben',
      positive: 'Positive Antwort', declined: 'Abgelehnt', replied: 'Geantwortet', feedbackLabel: 'Feedback', noContact: 'Kein direkter Kontakt gefunden', matchesTitle: 'Ihre Treffer',
      verify: 'Bitte bestätigen Sie Ihre E-Mail-Adresse ({email}).', resendVerify: 'Bestätigungs-E-Mail erneut senden',
      payToStart: 'Schließen Sie Ihre Zahlung ab, um den Agenten zu starten.', ended: 'Ihr Zugang ist abgelaufen – der Agent pausiert.', endsOn: 'Ihr Zugang endet am {date} (noch {days}).',
      pay: 'Bezahlen & starten', reactivate: 'Reaktivieren', renew: 'Verlängern', apply: 'Bewerben →', posted: 'Veröffentlicht {when}', untitled: 'Stelle ohne Titel', searching: 'Noch keine Treffer – schauen Sie bald wieder vorbei.',
      stopFound: '🎉 Ich habe gefunden, was ich suchte', stopMore: 'Stopp – keine weiteren senden', stopThanks: '🎉 Schön, dass Sie etwas gefunden haben!', stopDone: 'In Ordnung, wir senden keine neuen Anzeigen mehr.',
    },
    setup: {
      title: 'Wo und wen sollen wir suchen?', titleEdit: 'Suche ändern', intro: 'Wir haben Ihre Leistung so verstanden: {summary}. Je genauer Ihr Idealkunde beschrieben ist, desto besser die Kontakte.',
      country: 'Land', city: 'Stadt', cityHint: 'Leer lassen, um in den größten Städten des Landes zu suchen.', pickCountry: 'Land wählen…',
      ideal: 'Idealkunde', idealHint: 'Beschreiben Sie, wer Ihre Leistung kaufen würde (Größe, Situation, Bedarf). Der Agent nutzt das, um Unternehmen ohne Interesse auszusortieren.',
      industries: 'Zielbranchen', industriesHint: 'Durch Kommas getrennt. Frei änderbar.', language: 'Sprache der E-Mails und Dokumente', languageAuto: 'Automatisch (Sprache des Suchlands: {lang})',
      save: 'Suche starten', saveEdit: 'Änderungen speichern', doneTitle: 'Gespeichert ✅', doneText: 'Die Suche beginnt morgen. Sie erhalten bis zu 3 Kontakte pro Tag – nur Unternehmen mit erkennbarem Interesse.',
    },
    account: {
      title: 'Konto', profile: 'Profil', name: 'Name', email: 'E-Mail', phone: 'Telefon', since: 'Mitglied seit', verified: 'bestätigt', notVerified: 'nicht bestätigt', plan: 'Tarif',
      active: 'Aktiv', pending: 'Zahlung ausstehend', expired: 'Abgelaufen', activeUntil: 'Aktiv bis', noEnd: 'Ohne Enddatum', price: 'Ihr Preis', perYear: '/ Jahr', renewBtn: 'Verlängern',
      payBtn: 'Bezahlen & starten', reactivateBtn: 'Reaktivieren', settingsBtn: 'Sucheinstellungen', changePw: 'Passwort ändern', curPw: 'Aktuelles Passwort', newPw: 'Neues Passwort', repeatPw: 'Neues Passwort wiederholen',
      update: 'Passwort aktualisieren', updated: 'Passwort aktualisiert. Andere Geräte wurden abgemeldet.', mismatch: 'Die neuen Passwörter stimmen nicht überein.',
      dataTitle: 'Daten & Löschung', dataText: 'Sie können jederzeit die Löschung Ihres Kontos und aller Daten verlangen.', dataEmail: 'Schreiben Sie an {email} von Ihrer registrierten Adresse.',
    },
    renew: {
      titleFirst: 'Registrierung abschließen', titleExpired: 'Agent reaktivieren', titleRenew: 'Tarif verlängern',
      subFirst: 'Ihr Agent startet am Morgen nach der Zahlungsbestätigung.', subExpired: 'Ihr Zugang endete am {date}. Kontakte und Einstellungen sind gespeichert.', subRenew: 'Ihr Zugang läuft bis {date}. Eine Verlängerung hängt den neuen Zeitraum daran – Sie verlieren keinen Tag.',
      paidNotice: 'Zahlung eingegangen – Ihr Konto wird aktiviert. Das dauert einige Sekunden; Sie erhalten eine Bestätigungs-E-Mail.', looksFor: 'Ihr Agent sucht:', in: 'in',
      noEnd: 'Ihr Tarif hat kein Enddatum – nichts zu bezahlen.', invoices: 'Rechnungen & Verträge', invoice: 'Rechnung', receipt: 'Beleg', agreement: 'Vertrag', awaiting: 'Zahlung ausstehend', paidBadge: 'bezahlt',
      period: 'Zeitraum', year: '1 Jahr', years: '{n} Jahre', months: '{n} Monate', promo: 'Promo-Code', optional: 'optional', apply: 'Anwenden', codeApplied: 'Code angewendet',
      billingTitle: 'Rechnungsdaten (für Ihre Rechnung)', company: 'Firma (optional)', taxId: 'Steuernr./USt-IdNr. (optional)', address: 'Adresse', addressPh: 'Straße, Ort', country: 'Land',
      accept: 'Ich akzeptiere den Dienstleistungsvertrag für {period}. Eine Kopie für den gewählten Zeitraum wird mit der Rechnung gesendet.', payCard: 'Mit Karte bezahlen', payBank: 'Per Banküberweisung bezahlen', redirecting: 'Weiterleitung…', preparing: 'Rechnung wird erstellt…',
      errFields: 'Bitte Rechnungsadresse und Land ausfüllen.', errAccept: 'Bitte akzeptieren Sie den Dienstleistungsvertrag, um fortzufahren.', errNet: 'Netzwerkfehler – bitte erneut versuchen.', errGeneric: 'Etwas ist schiefgelaufen.',
      bankSent: 'Wir haben Rechnung und Dienstleistungsvertrag an {email} gesendet.', bankReady: 'Rechnung und Vertrag sind bereit – unten herunterladen.', amount: 'Betrag', reference: 'Verwendungszweck (erforderlich)', due: 'Fällig',
      dlInvoice: 'Rechnung (PDF)', dlAgreement: 'Vertrag (PDF)', bankNote: 'Ihr Agent startet, sobald wir die Zahlung bestätigt haben (meist innerhalb eines Werktags). Sie erhalten eine Bestätigungs-E-Mail.',
      bankLabel: 'Bank', holder: 'Kontoinhaber', onePayment: 'eine Zahlung für den gewählten Zeitraum. Kein automatisches Abo.',
    },
    contact: {
      title: 'Sollen wir für Sie Kontakt aufnehmen?', intro: 'Wir entwerfen eine kurze Vorstellung auf Basis Ihrer Leistung. Sie können sie lesen und bearbeiten, bevor etwas gesendet wird.', yourName: 'Ihr Name oder Unternehmen', yourPhone: 'Ihre Telefonnummer',
      namePh: 'z. B. Muster GmbH oder Max Mustermann', sigNote: 'Wir fügen diese Angaben als Signatur hinzu, damit das Unternehmen weiß, wen es zurückkontaktieren kann.', write: 'Nachricht erstellen', review: 'Nachricht prüfen und bearbeiten',
      sigHint: 'Name und Telefon werden als Signatur angefügt, dazu ein Ein-Klick-Abmeldelink für den Empfänger.', back: 'Zurück', send: 'E-Mail senden', sending: 'Wird gesendet…', working: 'Wird bearbeitet…',
      done: '✅ Erledigt – wir haben in Ihrem Namen Kontakt aufgenommen. Sie erhalten jede Antwort in Kopie.', already: 'Bereits gesendet', alreadyText: 'Wir haben {company} bereits in Ihrem Namen kontaktiert.', noEmail: 'Keine E-Mail hinterlegt', noEmailText: 'Für dieses Unternehmen liegt noch keine Kontakt-E-Mail vor.',
    },
    feedback: {
      title: 'Wie ist es gelaufen?', converted: 'Konvertiert', convertedD: 'Dieser Kontakt wurde Kunde', relevant: 'Relevant', relevantD: 'Gute Übereinstimmung, Gespräch läuft', noResponse: 'Keine Antwort', noResponseD: 'Kontaktiert, nichts gehört',
      notRelevant: 'Nicht relevant', notRelevantD: 'Passt nicht zu meiner Leistung', thanks: 'Danke! Gespeichert: {label}. Das hilft uns, beim nächsten Mal bessere Treffer zu finden.', error: 'Etwas ist schiefgelaufen – bitte erneut versuchen.',
    },
  },
  unsub: { title: 'Weitere E-Mails abbestellen', text: 'Bestätigen Sie, und wir kontaktieren diese Adresse nie wieder.', btn: 'Ja, abmelden', working: 'Wird bearbeitet…', done: 'Erledigt – Sie erhalten keine weiteren E-Mails von uns.', error: 'Etwas ist schiefgelaufen – bitte erneut versuchen.', invalidTitle: 'Ungültiger Link', invalidText: 'Dieser Abmeldelink ist ungültig. Antworten Sie auf die E-Mail und bitten Sie um Entfernung – wir erledigen das manuell.' },
  ai: {
    outreachSystem: 'Schreibe eine kurze, professionelle, nicht aufdringliche geschäftliche Vorstellungs-E-Mail auf {lang}, vom Absender an das empfangende Unternehmen. Stütze dich NUR auf die angegebenen Fakten – erfinde nichts über eine der beiden Seiten. Nenne EINEN konkreten, relevanten Grund, warum gerade DIESES Unternehmen kontaktiert wird (nutze "Why this company"). Maximal 110 Wörter. KEINE Grußformel/Signatur – sie wird separat angehängt.',
    followUpSystem: 'Schreibe eine sehr kurze, höfliche Nachfass-E-Mail auf {lang} (max. 60 Wörter) an ein Unternehmen, das auf die erste Vorstellung nicht geantwortet hat. Beziehe dich kurz auf die erste E-Mail, sei nicht aufdringlich, biete eine einfache Möglichkeit zur Absage. KEINE Grußformel/Signatur.',
  },
}
