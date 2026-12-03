import type { Dict } from './en'

export const it: Dict = {
  langName: 'Italian (italiano)',
  hi: 'Buongiorno {name},',
  regards: 'Cordiali saluti,',
  month: { one: '{n} mese', many: '{n} mesi' },
  day: { one: '{n} giorno', many: '{n} giorni' },
  open: 'Apri la mia dashboard',
  email: {
    footerAuto: 'Ricevi questo messaggio perché hai un account su {brand}.',
    leads: {
      subject: { one: '{n} nuovo contatto per te', many: '{n} nuovi contatti per te' },
      intro: 'Ecco le aziende di oggi che sembrano una vera opportunità per il tuo servizio:',
      why: 'Perché questa azienda', category: 'Categoria', match: '{n}% di corrispondenza', noContact: 'Nessun contatto diretto trovato',
      contactBtn: 'Contattala per me', feedbackBtn: 'Lascia un feedback', contact: 'Contatto', email: 'Email', phone: 'Telefono',
      note: 'Le aziende sono scelte dall’IA in base ai loro siti ufficiali. Se una non è adatta, dillo con “Lascia un feedback”: l’agente impara.',
      loginNote: 'Ti verrà chiesto di accedere.',
    },
    noResults: {
      subject: 'Oggi nessuna nuova azienda',
      body: 'Abbiamo esaminato tutte le aziende trovate per “{industry}” a {location} e oggi non c’è nulla di nuovo che si adatti. Vuoi ampliare l’area, aggiungere categorie correlate o cambiare località?',
      btn: 'Modifica le impostazioni di ricerca',
    },
    welcome: {
      subject: 'Benvenuto — imposta la password e l’area di ricerca',
      body: 'Abbiamo capito il tuo servizio così: {summary}. Per iniziare, imposta una password e dicci dove cercare i clienti.',
      btn: 'Imposta la password',
    },
    activation: {
      subjectNew: 'Benvenuto su {brand} — il tuo agente è attivo', subjectRenewal: 'Rinnovo confermato — attivo fino al {until}',
      bodyNew: 'Il pagamento è confermato e il tuo agente inizia a lavorare domani mattina.',
      bodyRenewal: 'Grazie — il rinnovo è confermato.',
      until: 'Il tuo accesso è attivo fino al {until} (pagato: €{amount}).',
      attached: 'La ricevuta di pagamento e il contratto di servizio sono allegati a questa email.',
      promise: 'Ogni giorno riceverai fino a 3 aziende che sembrano una vera opportunità per il tuo servizio, ciascuna con un breve motivo.',
      loginNote: 'Puoi accedere in qualsiasi momento con email e password. Dimenticata? Usa “Password dimenticata” nella pagina di accesso.',
    },
    reminder: {
      subjectOne: 'Il tuo accesso scade domani', subjectMany: 'Il tuo accesso scade tra {days}',
      body: 'Il tuo accesso a {brand} scade tra {days}. Finora hai ricevuto {leads} contatti, di cui {converted} sono diventati clienti.',
      note: 'Rinnova ora: il nuovo periodo si aggiunge a quello attuale, non perdi nessun giorno.',
      btn: 'Rinnova il piano',
    },
    expired: {
      subject: 'Il tuo accesso è terminato — riprendi da dove avevi lasciato',
      body: 'Il tuo accesso è terminato e l’agente ha smesso di cercare. Hai ricevuto {leads} contatti ({converted} convertiti). Contatti e impostazioni sono salvati.',
      btn: 'Riattiva il piano',
    },
    bank: {
      subject: 'Fattura {number} — dati di pagamento per {brand}',
      intro: 'Grazie per aver scelto {brand}. Per avviare il servizio per {period}, effettua il pagamento con bonifico bancario:',
      amount: 'Importo', reference: 'Causale (da indicare)', due: 'Scadenza', bank: 'Banca', account: 'IBAN / Conto', swift: 'SWIFT/BIC', currency: 'Valuta',
      noBank: 'I nostri dati bancari sono nella fattura allegata.',
      attachedNote: 'In allegato trovi la fattura e il contratto di servizio per i tuoi archivi. Il tuo agente parte appena confermiamo il pagamento — di solito entro un giorno lavorativo — e riceverai un’email di conferma.',
      questions: 'Domande? Rispondi semplicemente a questa email.',
    },
    reset: {
      subjectReset: 'Reimposta la tua password di {brand}', subjectInvite: 'Imposta la password — {brand}',
      bodyReset: 'Abbiamo ricevuto una richiesta di reimpostazione della password. Questo link vale 1 ora e una sola volta:',
      bodyInvite: 'Il tuo account {brand} è pronto. Scegli una password per accedere:',
      btnReset: 'Reimposta la password', btnInvite: 'Imposta la password',
      ignore: 'Se non l’hai richiesto, ignora questa email: la password resta invariata.',
    },
    verify: { subject: 'Conferma la tua email — {brand}', body: 'Conferma che questo è il tuo indirizzo email:', btn: 'Conferma email' },
    student: { subject: '{n} nuove offerte di lavoro per te', intro: 'Ecco annunci recenti in linea con il tuo profilo:', apply: 'Candidati', posted: 'Pubblicato {when}', untitled: 'Posizione senza titolo' },
    reply: {
      positive: 'Risposta positiva', neutral: 'Risposta ricevuta', negative: 'Rifiuto',
      from: 'Da', company: 'Azienda', subject: 'Oggetto', canReply: 'Puoi rispondere direttamente a questa email per rispondere a {company}.',
    },
    testBanner: 'MODALITÀ TEST — questo messaggio sarebbe andato a {to}',
  },
  outreach: {
    subject: 'Presentazione: {sender}',
    footer: 'Questo messaggio è stato inviato per conto di {sender} tramite {brand}. Se preferisci non ricevere altri messaggi, annulla l’iscrizione qui e non ti contatteremo mai più:',
    optOutLink: 'annulla l’iscrizione qui',
    draftDefaultReason: 'Opera nel settore “{industry}”',
  },
  pdf: {
    from: 'DA', billTo: 'INTESTATARIO', no: 'N.', issued: 'Emessa', due: 'Scadenza', paid: 'Pagata', description: 'Descrizione', net: 'Netto', vat: 'IVA', total: 'Totale',
    receiptTitle: 'Ricevuta di pagamento / Fattura', proformaTitle: 'Fattura proforma', taxId: 'P.IVA/C.F.', attn: 'Alla c.a. di',
    service: '{brand} - servizio per {period}', servicePeriod: 'Periodo del servizio: dal {from} al {to}', servicePeriodPending: 'Periodo del servizio: {period}, dalla conferma del pagamento',
    subtotal: 'Subtotale (netto)', vatRate: 'IVA {rate}%', vatNA: 'IVA (non applicabile)', totalDue: 'Totale da pagare', totalPaid: 'Totale pagato',
    bankTitle: 'Dati di pagamento (bonifico bancario)', iban: 'IBAN / Conto', swift: 'SWIFT/BIC', currency: 'Valuta', reference: 'Causale (obbligatoria)', amount: 'Importo', dueDate: 'Scadenza',
    startsAfter: 'Il servizio parte appena confermiamo il pagamento, di solito entro un giorno lavorativo.',
    paidCard: 'Pagata integralmente il {date} (pagamento con carta). Grazie.', paidBank: 'Pagata integralmente il {date} (bonifico bancario). Grazie.', paidOther: 'Pagata integralmente il {date}. Grazie.',
    fileInvoice: 'Fattura', fileReceipt: 'Ricevuta', fileAgreement: 'Contratto',
  },
  contract: {
    title: 'CONTRATTO DI SERVIZIO', ref: 'Rif.', provider: 'FORNITORE', client: 'CLIENTE', issuedElectronically: 'Emesso elettronicamente',
    represented: 'Rappresentato da {name}', accepted: 'Accettato elettronicamente il {when} UTC', acceptedIp: ', IP {ip}', pending: 'Accettazione in attesa',
    defaultLaw: 'la legge della Repubblica d’Albania', companyName: '(ragione sociale)', address: '(indirizzo)',
    template: `## 1. Parti
Il presente Contratto di servizio ("Contratto") è concluso il {{DATE}} a {{CITY}} tra:
{{SELLER_NAME}}, {{SELLER_ADDRESS}}, P.IVA/C.F. {{SELLER_TAXID}} ("Fornitore"), e
{{BUYER_NAME}}, {{BUYER_ADDRESS}}, P.IVA/C.F. {{BUYER_TAXID}} ("Cliente").

## 2. Oggetto del Contratto
Il Fornitore concede al Cliente l'accesso a {{SERVICE}}: un servizio automatizzato che, ogni giorno lavorativo, individua aziende potenzialmente interessate al servizio del Cliente, le valuta con intelligenza artificiale e consegna fino a tre contatti aziendali qualificati con un breve motivo per ciascuno. Su richiesta esplicita del Cliente e dopo che questi ha esaminato il messaggio, il Fornitore può inviare un'email di presentazione a un'azienda selezionata per conto del Cliente.

## 3. Durata
Il Contratto ha validità di {{MONTHS}}, a decorrere dal giorno in cui il Fornitore conferma la ricezione del pagamento (fattura {{INVOICE_NUMBER}}). Non si rinnova automaticamente. Il Fornitore avviserà il Cliente prima della scadenza; il Cliente può rinnovare con un nuovo pagamento.

## 4. Corrispettivo e pagamento
Il corrispettivo per l'intera durata è {{PRICE}}, come indicato nella fattura {{INVOICE_NUMBER}}, pagabile in anticipo con carta o bonifico bancario sul/sui conto/i indicato/i in fattura, usando il numero di fattura come causale. L'accesso inizia dopo la conferma del pagamento.

## 5. Obblighi del Fornitore
Il Fornitore erogherà il servizio con ragionevole cura e competenza, manterrà riservate le informazioni del Cliente e tratterà i dati personali solo per erogare il servizio. Il Fornitore non garantisce che un contatto porti a una vendita, una risposta o un contratto; i risultati dipendono da fattori al di fuori del suo controllo.

## 6. Obblighi del Cliente
Il Cliente fornirà informazioni accurate, userà il servizio in modo lecito ed è l'unico responsabile del contenuto di ogni messaggio che approva per l'invio. Il Cliente rispetterà le norme applicabili in materia di comunicazioni indesiderate, marketing e protezione dei dati, nonché la richiesta di qualsiasi azienda di non essere contattata.

## 7. Protezione dei dati
Il Fornitore conserva i dati dell'account del Cliente, la descrizione della sua attività, i contatti trovati per lui e i suoi feedback per erogare e migliorare il servizio. I dati di contatto delle aziende sono raccolti da siti web pubblici. Su richiesta scritta il Fornitore cancellerà l'account del Cliente e i dati associati, salvo obblighi di conservazione di legge (ad esempio la documentazione contabile).

## 8. Responsabilità
Nei limiti consentiti dalla legge, la responsabilità complessiva del Fornitore ai sensi del presente Contratto è limitata ai corrispettivi pagati dal Cliente per la durata in corso; il Fornitore non risponde di danni indiretti o consequenziali, mancato guadagno o risultati commerciali.

## 9. Risoluzione e rimborsi
Ciascuna parte può risolvere il Contratto per grave inadempimento non sanato entro 14 giorni dalla comunicazione scritta. I corrispettivi già pagati per una durata iniziata non sono rimborsabili, salvo obbligo di legge o mancata erogazione del servizio da parte del Fornitore.

## 10. Legge applicabile
Il presente Contratto è regolato da {{LAW}}. Le parti tenteranno prima di risolvere amichevolmente ogni controversia; in difetto, sono competenti i tribunali di {{CITY}}.

## 11. Accettazione elettronica
Il Cliente accetta il presente Contratto elettronicamente spuntando la casella di accettazione al momento dell'ordine. Data, ora e indirizzo IP dell'accettazione valgono come firma del Cliente.`,
  },
  ui: {
    nav: { leads: 'Contatti', settings: 'Impostazioni di ricerca', billing: 'Piano e pagamenti', account: 'Account', logout: 'Esci' },
    leads: {
      title: 'I tuoi contatti', settingsBtn: 'Impostazioni di ricerca', statLeads: 'Contatti', statReplies: 'Risposte positive', statConverted: 'Convertiti', statDays: 'Giorni rimanenti', statDone: 'Completato',
      empty: 'Ancora nessun contatto — i primi arrivano dopo aver impostato l’area di ricerca e l’esecuzione dell’agente.', contacted: 'Contattata', contactBtn: 'Contattala per me', feedbackBtn: 'Lascia un feedback',
      positive: 'Risposta positiva', declined: 'Rifiutato', replied: 'Ha risposto', feedbackLabel: 'Feedback', noContact: 'Nessun contatto diretto trovato', matchesTitle: 'Le tue corrispondenze',
      verify: 'Conferma il tuo indirizzo email ({email}).', resendVerify: 'Reinvia l’email di conferma',
      payToStart: 'Completa il pagamento per avviare il tuo agente.', ended: 'Il tuo accesso è terminato — l’agente è in pausa.', endsOn: 'Il tuo accesso termina il {date} (ancora {days}).',
      pay: 'Paga e inizia', reactivate: 'Riattiva', renew: 'Rinnova', apply: 'Candidati →', posted: 'Pubblicato {when}', untitled: 'Posizione senza titolo', searching: 'Ancora nessuna corrispondenza — ricontrolla presto.',
      stopFound: '🎉 Ho trovato quello che cercavo', stopMore: 'Basta — non inviarmi altro', stopThanks: '🎉 Siamo felici che tu abbia trovato qualcosa!', stopDone: 'Ok, abbiamo smesso di inviarti nuovi annunci.',
    },
    setup: {
      title: 'Dove e chi dobbiamo cercare?', titleEdit: 'Modifica la ricerca', intro: 'Abbiamo capito il tuo servizio così: {summary}. Più preciso è il cliente ideale, migliori sono i contatti.',
      country: 'Paese', city: 'Città', cityHint: 'Lascia vuoto per cercare nelle principali città del paese.', pickCountry: 'Scegli un paese…',
      ideal: 'Cliente ideale', idealHint: 'Descrivi chi comprerebbe il tuo servizio (dimensione, situazione, bisogno). L’agente lo usa per scartare aziende senza interesse.',
      industries: 'Settori target', industriesHint: 'Separati da virgole. Modificali liberamente.', language: 'Lingua di email e documenti', languageAuto: 'Automatica (lingua del paese di ricerca: {lang})',
      save: 'Inizia la ricerca', saveEdit: 'Salva le modifiche', doneTitle: 'Salvato ✅', doneText: 'La ricerca parte domani. Ricevi fino a 3 contatti al giorno — solo aziende con interesse evidente.',
    },
    account: {
      title: 'Account', profile: 'Profilo', name: 'Nome', email: 'Email', phone: 'Telefono', since: 'Iscritto dal', verified: 'verificata', notVerified: 'non verificata', plan: 'Piano',
      active: 'Attivo', pending: 'In attesa di pagamento', expired: 'Scaduto', activeUntil: 'Attivo fino al', noEnd: 'Senza scadenza', price: 'Il tuo prezzo', perYear: '/ anno', renewBtn: 'Rinnova / estendi',
      payBtn: 'Paga e inizia', reactivateBtn: 'Riattiva', settingsBtn: 'Impostazioni di ricerca', changePw: 'Cambia password', curPw: 'Password attuale', newPw: 'Nuova password', repeatPw: 'Ripeti la nuova password',
      update: 'Aggiorna password', updated: 'Password aggiornata. Gli altri dispositivi sono stati disconnessi.', mismatch: 'Le nuove password non coincidono.',
      dataTitle: 'Dati e cancellazione', dataText: 'Puoi chiederci in qualsiasi momento di cancellare l’account e tutti i dati.', dataEmail: 'Scrivi a {email} dall’indirizzo registrato.',
    },
    renew: {
      titleFirst: 'Completa la registrazione', titleExpired: 'Riattiva il tuo agente', titleRenew: 'Rinnova il tuo piano',
      subFirst: 'Il tuo agente parte la mattina dopo la conferma del pagamento.', subExpired: 'Il tuo accesso è terminato il {date}. Contatti e impostazioni sono salvati.', subRenew: 'Il tuo accesso vale fino al {date}. Rinnovando ora il nuovo periodo si aggiunge dopo quella data — non perdi nessun giorno.',
      paidNotice: 'Pagamento ricevuto — attivazione in corso. Servono pochi secondi; riceverai un’email di conferma.', looksFor: 'Il tuo agente cercherà:', in: 'a',
      noEnd: 'Il tuo piano non ha scadenza — nulla da pagare.', invoices: 'Fatture e contratti', invoice: 'Fattura', receipt: 'Ricevuta', agreement: 'Contratto', awaiting: 'in attesa di pagamento', paidBadge: 'pagata',
      period: 'Periodo', year: '1 anno', years: '{n} anni', months: '{n} mesi', promo: 'Codice promozionale', optional: 'facoltativo', apply: 'Applica', codeApplied: 'Codice applicato',
      billingTitle: 'Dati di fatturazione (per la fattura)', company: 'Azienda (facoltativo)', taxId: 'P.IVA/C.F. (facoltativo)', address: 'Indirizzo', addressPh: 'Via, città', country: 'Paese',
      accept: 'Accetto il contratto di servizio per {period}. Una copia per il periodo scelto viene inviata con la fattura.', payCard: 'Paga con carta', payBank: 'Paga con bonifico bancario', redirecting: 'Reindirizzamento…', preparing: 'Preparazione della fattura…',
      errFields: 'Compila indirizzo di fatturazione e paese.', errAccept: 'Accetta il contratto di servizio per continuare.', errNet: 'Errore di rete — riprova.', errGeneric: 'Qualcosa è andato storto.',
      bankSent: 'Abbiamo inviato fattura e contratto di servizio a {email}.', bankReady: 'Fattura e contratto sono pronti — scaricali qui sotto.', amount: 'Importo', reference: 'Causale (obbligatoria)', due: 'Scadenza',
      dlInvoice: 'Fattura (PDF)', dlAgreement: 'Contratto (PDF)', bankNote: 'Il tuo agente parte appena confermiamo il pagamento (di solito entro un giorno lavorativo). Riceverai un’email di conferma.',
      bankLabel: 'Banca', holder: 'Intestatario', onePayment: 'un solo pagamento per il periodo scelto. Nessun abbonamento automatico.',
    },
    contact: {
      title: 'Vuoi che li contattiamo noi per te?', intro: 'Prepareremo una breve presentazione basata sul tuo servizio. Puoi leggerla e modificarla prima dell’invio.', yourName: 'Il tuo nome o azienda', yourPhone: 'Il tuo numero di telefono',
      namePh: 'es. Rossi Consulting, o Mario Rossi', sigNote: 'Aggiungiamo questi dati come firma, così l’azienda sa chi ricontattare.', write: 'Scrivi il mio messaggio', review: 'Rivedi e modifica il messaggio',
      sigHint: 'Nome e telefono vengono aggiunti come firma, più un link di disiscrizione con un clic per il destinatario.', back: 'Indietro', send: 'Invia email', sending: 'Invio in corso…', working: 'Elaborazione…',
      done: '✅ Fatto — li abbiamo contattati a tuo nome. Riceverai in copia ogni risposta.', already: 'Già inviato', alreadyText: 'Abbiamo già contattato {company} a tuo nome.', noEmail: 'Nessuna email', noEmailText: 'Non abbiamo ancora un’email di contatto per questa azienda.',
    },
    feedback: {
      title: 'Com’è andata?', converted: 'Convertito', convertedD: 'Questo contatto è diventato cliente', relevant: 'Pertinente', relevantD: 'Buona corrispondenza, ancora in trattativa', noResponse: 'Nessuna risposta', noResponseD: 'Contattata, nessuna risposta',
      notRelevant: 'Non pertinente', notRelevantD: 'Non adatta al mio servizio', thanks: 'Grazie! Salvato: {label}. Ci aiuta a trovare corrispondenze migliori la prossima volta.', error: 'Qualcosa è andato storto — riprova.',
    },
  },
  unsub: { title: 'Annulla l’iscrizione alle email future', text: 'Conferma e non contatteremo mai più questo indirizzo.', btn: 'Sì, annulla l’iscrizione', working: 'Elaborazione…', done: 'Fatto — non riceverai più email da noi.', error: 'Qualcosa è andato storto — riprova.', invalidTitle: 'Link non valido', invalidText: 'Questo link di disiscrizione non è valido. Rispondi all’email e chiedi di essere rimosso: lo faremo manualmente.' },
  ai: {
    outreachSystem: 'Scrivi una breve email di presentazione commerciale, professionale e non insistente, in {lang}, dal mittente all’azienda destinataria. Basati SOLO sui fatti forniti: non inventare nulla su nessuna delle due parti. Indica UN motivo specifico e pertinente per cui si contatta QUESTA azienda (usa "Why this company"). Massimo 110 parole. NON includere formula di chiusura/firma: viene aggiunta separatamente.',
    followUpSystem: 'Scrivi una brevissima email di sollecito cortese in {lang} (max 60 parole) a un’azienda che non ha risposto alla prima presentazione. Fai un breve riferimento alla prima email, non essere insistente, offri un modo semplice per dire di no. NON includere formula di chiusura/firma.',
  },
}
