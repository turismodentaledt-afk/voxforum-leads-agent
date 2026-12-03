import type { Dict } from './en'

export const sq: Dict = {
  langName: 'Albanian (shqip)',
  hi: 'Përshëndetje {name},',
  regards: 'Me respekt,',
  month: { one: '{n} muaj', many: '{n} muaj' },
  day: { one: '{n} ditë', many: '{n} ditë' },
  open: 'Hap dashboard-in tim',
  email: {
    footerAuto: 'Po e merrni këtë sepse keni një llogari në {brand}.',
    leads: {
      subject: { one: '{n} kontakt i ri për ju', many: '{n} kontakte të reja për ju' },
      intro: 'Këto janë kompanitë e sotme që duken një përshtatje e vërtetë për shërbimin tuaj:',
      why: 'Pse kjo kompani', category: 'Kategoria', match: '{n}% përputhje', noContact: 'Nuk u gjet kontakt i drejtpërdrejtë',
      contactBtn: 'Kontaktoji ju për mua', feedbackBtn: 'Jep feedback', contact: 'Kontakt', email: 'Email', phone: 'Telefon',
      note: 'Kompanitë zgjidhen nga AI sipas faqes së tyre zyrtare. Nëse një nuk përshtatet, na e thoni me “Jep feedback” — agjenti mëson nga kjo.',
      loginNote: 'Do t’ju kërkohet të hyni në llogari.',
    },
    noResults: {
      subject: 'Sot nuk ka kompani të reja',
      body: 'Kaluam të gjitha kompanitë që gjetëm për “{industry}” në {location} dhe sot nuk ka asgjë të re që përshtatet. Dëshironi ta zgjerojmë zonën, të shtojmë kategori të lidhura ose ta ndryshojmë vendndodhjen?',
      btn: 'Ndrysho cilësimet e kërkimit',
    },
    welcome: {
      subject: 'Mirë se vini — vendosni fjalëkalimin dhe zonën e kërkimit',
      body: 'E kuptuam shërbimin tuaj si: {summary}. Për të filluar, vendosni një fjalëkalim dhe na tregoni ku të kërkojmë klientë.',
      btn: 'Vendos fjalëkalimin',
    },
    activation: {
      subjectNew: 'Mirë se vini në {brand} — agjenti juaj është aktiv', subjectRenewal: 'Rinovimi u konfirmua — aktiv deri më {until}',
      bodyNew: 'Pagesa u konfirmua dhe agjenti juaj fillon punën nesër në mëngjes.',
      bodyRenewal: 'Faleminderit — rinovimi juaj u konfirmua.',
      until: 'Qasja juaj është aktive deri më {until} (paguar: €{amount}).',
      attached: 'Kuponi i pagesës dhe kontrata e shërbimit janë bashkëlidhur këtij email-i.',
      promise: 'Çdo ditë do të merrni deri në 3 kompani që duken një përshtatje e vërtetë për shërbimin tuaj, secila me një arsye të shkurtër.',
      loginNote: 'Mund të hyni kurdo me email dhe fjalëkalim. E harruat? Përdorni “Harrova fjalëkalimin” te faqja e hyrjes.',
    },
    reminder: {
      subjectOne: 'Qasja juaj mbaron nesër', subjectMany: 'Qasja juaj mbaron pas {days}',
      body: 'Qasja juaj në {brand} mbaron pas {days}. Deri tani keni marrë {leads} kontakte, nga të cilat {converted} u bënë klientë.',
      note: 'Rinovoni tani dhe periudha e re shtohet pas asaj aktuale — nuk humbni asnjë ditë.',
      btn: 'Rinovo planin',
    },
    expired: {
      subject: 'Qasja juaj përfundoi — vazhdoni aty ku mbetët',
      body: 'Qasja juaj përfundoi dhe agjenti ka ndaluar kërkimin. Keni marrë {leads} kontakte ({converted} të konvertuara). Kontaktet dhe cilësimet tuaja janë të ruajtura.',
      btn: 'Riaktivizo planin',
    },
    bank: {
      subject: 'Fatura {number} — të dhënat e pagesës për {brand}',
      intro: 'Faleminderit që zgjodhët {brand}. Për të nisur shërbimin për {period}, ju lutemi paguani me transfertë bankare:',
      amount: 'Shuma', reference: 'Referenca e pagesës (ju lutemi shkruajeni)', due: 'Afati i pagesës', bank: 'Banka', account: 'IBAN / Llogaria', swift: 'SWIFT/BIC', currency: 'Monedha',
      noBank: 'Të dhënat bankare janë te fatura e bashkëlidhur.',
      attachedNote: 'Të bashkëlidhura gjeni faturën dhe kontratën e shërbimit për arkivën tuaj. Agjenti fillon sapo ta konfirmojmë pagesën — zakonisht brenda një dite pune — dhe do të merrni një email konfirmimi.',
      questions: 'Pyetje? Thjesht përgjigjuni këtij email-i.',
    },
    reset: {
      subjectReset: 'Rivendosni fjalëkalimin tuaj në {brand}', subjectInvite: 'Vendosni fjalëkalimin — {brand}',
      bodyReset: 'Morëm një kërkesë për rivendosjen e fjalëkalimit. Ky link vlen 1 orë dhe vetëm një herë:',
      bodyInvite: 'Llogaria juaj në {brand} është gati. Zgjidhni një fjalëkalim për të hyrë:',
      btnReset: 'Rivendos fjalëkalimin', btnInvite: 'Vendos fjalëkalimin',
      ignore: 'Nëse nuk e keni kërkuar ju, injorojeni këtë email — fjalëkalimi mbetet i njëjtë.',
    },
    verify: { subject: 'Konfirmoni email-in tuaj — {brand}', body: 'Ju lutemi konfirmoni që ky është adresa juaj e email-it:', btn: 'Konfirmo email-in' },
    student: { subject: '{n} punë të reja për ju', intro: 'Këto janë shpallje të freskëta që përputhen me profilin tuaj:', apply: 'Apliko', posted: 'Postuar {when}', untitled: 'Pozicion pa titull' },
    reply: {
      positive: 'Përgjigje pozitive', neutral: 'U mor përgjigje', negative: 'Refuzim',
      from: 'Nga', company: 'Kompania', subject: 'Tema', canReply: 'Mund t’i përgjigjeni drejtpërdrejt këtij email-i për t’iu përgjigjur {company}.',
    },
    testBanner: 'MODALITET TEST — ky mesazh do t’i shkonte {to}',
  },
  outreach: {
    subject: 'Prezantim: {sender}',
    footer: 'Ky mesazh u dërgua në emër të {sender} përmes {brand}. Nëse nuk dëshironi të na dëgjoni më, çregjistrohuni këtu dhe nuk do t’ju kontaktojmë kurrë më:',
    optOutLink: 'çregjistrohuni këtu',
    draftDefaultReason: 'Vepron në “{industry}”',
  },
  pdf: {
    from: 'SHITËSI', billTo: 'BLERËSI', no: 'Nr.', issued: 'Lëshuar', due: 'Afati', paid: 'Paguar', description: 'Përshkrimi', net: 'Neto', vat: 'TVSH', total: 'Totali',
    receiptTitle: 'Kupon pagese / Faturë', proformaTitle: 'Profaturë', taxId: 'NIPT/NUI', attn: 'Në vëmendje të',
    service: '{brand} - shërbim për {period}', servicePeriod: 'Periudha e shërbimit: {from} deri më {to}', servicePeriodPending: 'Periudha e shërbimit: {period}, nis kur konfirmohet pagesa',
    subtotal: 'Nëntotali (neto)', vatRate: 'TVSH {rate}%', vatNA: 'TVSH (nuk aplikohet)', totalDue: 'Totali për pagesë', totalPaid: 'Totali i paguar',
    bankTitle: 'Të dhënat e pagesës (transfertë bankare)', iban: 'IBAN / Llogaria', swift: 'SWIFT/BIC', currency: 'Monedha', reference: 'Referenca e pagesës (e detyrueshme)', amount: 'Shuma', dueDate: 'Afati i pagesës',
    startsAfter: 'Shërbimi nis sapo ta konfirmojmë pagesën, zakonisht brenda një dite pune.',
    paidCard: 'Paguar plotësisht më {date} (pagesë me kartë). Faleminderit.', paidBank: 'Paguar plotësisht më {date} (transfertë bankare). Faleminderit.', paidOther: 'Paguar plotësisht më {date}. Faleminderit.',
    fileInvoice: 'Fatura', fileReceipt: 'Kuponi', fileAgreement: 'Kontrata',
  },
  contract: {
    title: 'KONTRATË SHËRBIMI', ref: 'Ref.', provider: 'SHITËSI', client: 'KLIENTI', issuedElectronically: 'Lëshuar elektronikisht',
    represented: 'Përfaqësuar nga {name}', accepted: 'Pranuar elektronikisht më {when} UTC', acceptedIp: ', IP {ip}', pending: 'Pranimi në pritje',
    defaultLaw: 'ligjet e Republikës së Shqipërisë', companyName: '(emri i kompanisë)', address: '(adresa)',
    template: `## 1. Palët
Kjo Kontratë Shërbimi ("Kontrata") lidhet më {{DATE}} në {{CITY}} midis:
{{SELLER_NAME}}, {{SELLER_ADDRESS}}, NIPT/NUI {{SELLER_TAXID}} ("Ofruesi"), dhe
{{BUYER_NAME}}, {{BUYER_ADDRESS}}, NIPT/NUI {{BUYER_TAXID}} ("Klienti").

## 2. Objekti i Kontratës
Ofruesi i jep Klientit qasje në {{SERVICE}}: një shërbim i automatizuar që, çdo ditë pune, identifikon kompani që mund të interesohen për shërbimin e Klientit, i vlerëson me inteligjencë artificiale dhe dorëzon deri në tre kontakte kompanish të kualifikuara, me një arsye të shkurtër për secilën. Me kërkesë të shprehur të Klientit dhe pasi Klienti ka rishikuar mesazhin, Ofruesi mund të dërgojë një email prezantues te një kompani e zgjedhur në emër të Klientit.

## 3. Kohëzgjatja
Kontrata vlen për {{MONTHS}}, duke nisur nga dita kur Ofruesi konfirmon marrjen e pagesës (fatura {{INVOICE_NUMBER}}). Nuk rinovohet automatikisht. Ofruesi do ta kujtojë Klientin përpara mbarimit të afatit; Klienti mund të rinovojë me një pagesë të re.

## 4. Çmimi dhe pagesa
Çmimi për gjithë afatin është {{PRICE}}, siç tregohet te fatura {{INVOICE_NUMBER}}, i pagueshëm paraprakisht me kartë ose me transfertë bankare te llogaria/të llogaritë e treguara në faturë, duke përdorur numrin e faturës si referencë pagese. Qasja nis pasi pagesa konfirmohet.

## 5. Detyrimet e Ofruesit
Ofruesi do ta ofrojë shërbimin me kujdes dhe aftësi të arsyeshme, do t’i mbajë konfidenciale informacionet e Klientit dhe do t’i përpunojë të dhënat personale vetëm për ofrimin e shërbimit. Ofruesi nuk garanton që ndonjë kontakt do të sjellë shitje, përgjigje apo kontratë; rezultatet varen nga faktorë jashtë kontrollit të Ofruesit.

## 6. Detyrimet e Klientit
Klienti do të japë informacion të saktë, do ta përdorë shërbimin në mënyrë të ligjshme dhe është i vetmi përgjegjës për përmbajtjen e çdo mesazhi që miraton për t’u dërguar. Klienti do të respektojë ligjet në fuqi për mesazhet e padëshiruara, marketingun dhe mbrojtjen e të dhënave, si dhe çdo kërkesë të një kompanie për të mos u kontaktuar.

## 7. Mbrojtja e të dhënave
Ofruesi ruan të dhënat e llogarisë së Klientit, përshkrimin e biznesit të tij, kontaktet e gjetura për të dhe feedback-un e tij për të ofruar dhe përmirësuar shërbimin. Të dhënat e kontaktit të kompanive mblidhen nga faqe interneti publike. Me kërkesë me shkrim, Ofruesi do ta fshijë llogarinë e Klientit dhe të dhënat e lidhura, përveç kur ruajtja kërkohet me ligj (p.sh. dokumentet kontabël).

## 8. Përgjegjësia
Në masën që lejon ligji, përgjegjësia totale e Ofruesit sipas kësaj Kontrate kufizohet te tarifat e paguara nga Klienti për afatin aktual, dhe Ofruesi nuk mban përgjegjësi për humbje të tërthorta ose pasuese, fitim të humbur apo rezultate biznesi.

## 9. Ndërprerja dhe rimbursimet
Secila palë mund ta ndërpresë Kontratën për shkelje thelbësore që mbetet e pa-korrigjuar 14 ditë pas njoftimit me shkrim. Tarifat e paguara për një afat të nisur nuk rimbursohen, përveç kur kërkohet me ligj ose kur Ofruesi nuk e ofron shërbimin.

## 10. E drejta e zbatueshme
Kjo Kontratë rregullohet nga {{LAW}}. Palët së pari do të përpiqen t’i zgjidhin mosmarrëveshjet me mirëkuptim; në të kundërt, kompetente janë gjykatat e {{CITY}}.

## 11. Pranimi elektronik
Klienti e pranon këtë Kontratë në mënyrë elektronike duke shënuar kutinë e pranimit gjatë porosisë. Koha dhe IP-ja e regjistruar e pranimit shërbejnë si nënshkrim i Klientit.`,
  },
  ui: {
    nav: { leads: 'Kontaktet', settings: 'Cilësimet e kërkimit', billing: 'Plani & pagesat', account: 'Llogaria', logout: 'Dil' },
    leads: {
      title: 'Kontaktet tuaja', settingsBtn: 'Cilësimet e kërkimit', statLeads: 'Kontakte', statReplies: 'Përgjigje pozitive', statConverted: 'Të konvertuara', statDays: 'Ditë të mbetura', statDone: 'Përfunduar',
      empty: 'Ende s’ka kontakte — të parat vijnë pasi të vendoset zona e kërkimit dhe të xhirojë agjenti.', contacted: 'Kontaktuar', contactBtn: 'Kontaktoji ju për mua', feedbackBtn: 'Jep feedback',
      positive: 'Përgjigje pozitive', declined: 'Refuzuar', replied: 'Ka përgjigjur', feedbackLabel: 'Feedback', noContact: 'Nuk u gjet kontakt i drejtpërdrejtë', matchesTitle: 'Përputhjet tuaja',
      verify: 'Ju lutemi konfirmoni adresën tuaj të email-it ({email}).', resendVerify: 'Ridërgo email-in e konfirmimit',
      payToStart: 'Përfundoni pagesën për të nisur agjentin.', ended: 'Qasja juaj përfundoi — agjenti është në pauzë.', endsOn: 'Qasja juaj mbaron më {date} (edhe {days}).',
      pay: 'Paguaj & fillo', reactivate: 'Riaktivizo', renew: 'Rinovo', apply: 'Apliko →', posted: 'Postuar {when}', untitled: 'Pozicion pa titull', searching: 'Ende s’ka përputhje — kontrolloni sërish së shpejti.',
      stopFound: '🎉 E gjeta atë që kërkoja', stopMore: 'Ndalo — mos më dërgo më', stopThanks: '🎉 Gëzohemi që gjetët diçka!', stopDone: 'Në rregull, ndaluam dërgimin e shpalljeve të reja.',
    },
    setup: {
      title: 'Ku dhe kë duhet të kërkojmë?', titleEdit: 'Ndryshoni kërkimin', intro: 'E kuptuam shërbimin tuaj si: {summary}. Sa më i saktë klienti ideal, aq më të mira kontaktet.',
      country: 'Vendi', city: 'Qyteti', cityHint: 'Lëreni bosh për të kërkuar në qytetet kryesore të vendit.', pickCountry: 'Zgjidhni vendin…',
      ideal: 'Klienti ideal', idealHint: 'Përshkruani kush do ta blinte shërbimin tuaj (madhësi, situatë, nevojë). Agjenti e përdor për të refuzuar kompani pa interes.',
      industries: 'Industritë e synuara', industriesHint: 'Të ndara me presje. Ndryshojini lirshëm.', language: 'Gjuha e email-eve dhe dokumenteve', languageAuto: 'Automatike (gjuha e vendit të kërkimit: {lang})',
      save: 'Fillo kërkimin', saveEdit: 'Ruaj ndryshimet', doneTitle: 'U ruajt ✅', doneText: 'Kërkimi fillon nesër. Merrni deri në 3 kontakte në ditë — vetëm kompani me interes të dukshëm.',
    },
    account: {
      title: 'Llogaria', profile: 'Profili', name: 'Emri', email: 'Email', phone: 'Telefon', since: 'Anëtar që nga', verified: 'i verifikuar', notVerified: 'i paverifikuar', plan: 'Plani',
      active: 'Aktiv', pending: 'Në pritje të pagesës', expired: 'I skaduar', activeUntil: 'Aktiv deri më', noEnd: 'Pa datë mbarimi', price: 'Çmimi juaj', perYear: '/ vit', renewBtn: 'Rinovo / zgjat',
      payBtn: 'Paguaj & fillo', reactivateBtn: 'Riaktivizo', settingsBtn: 'Cilësimet e kërkimit', changePw: 'Ndrysho fjalëkalimin', curPw: 'Fjalëkalimi aktual', newPw: 'Fjalëkalimi i ri', repeatPw: 'Përsërit fjalëkalimin e ri',
      update: 'Përditëso fjalëkalimin', updated: 'Fjalëkalimi u përditësua. Pajisjet e tjera dolën nga llogaria.', mismatch: 'Fjalëkalimet e reja nuk përputhen.',
      dataTitle: 'Të dhënat & fshirja', dataText: 'Mund të na kërkoni të fshijmë llogarinë dhe të gjitha të dhënat në çdo kohë.', dataEmail: 'Shkruani te {email} nga adresa e regjistruar.',
    },
    renew: {
      titleFirst: 'Përfundoni regjistrimin', titleExpired: 'Riaktivizoni agjentin', titleRenew: 'Rinovoni planin',
      subFirst: 'Agjenti nis mëngjesin pasi të konfirmohet pagesa.', subExpired: 'Qasja juaj përfundoi më {date}. Kontaktet dhe cilësimet janë të ruajtura.', subRenew: 'Qasja juaj vlen deri më {date}. Rinovimi tani e shton periudhën e re pas kësaj date — nuk humbni asnjë ditë.',
      paidNotice: 'Pagesa u mor — llogaria po aktivizohet. Zgjat disa sekonda; do të merrni email konfirmimi.', looksFor: 'Agjenti do të kërkojë:', in: 'në',
      noEnd: 'Plani juaj s’ka datë mbarimi — s’ka çfarë të paguani.', invoices: 'Faturat & kontratat', invoice: 'Fatura', receipt: 'Kuponi', agreement: 'Kontrata', awaiting: 'në pritje të pagesës', paidBadge: 'paguar',
      period: 'Periudha', year: '1 vit', years: '{n} vite', months: '{n} muaj', promo: 'Kod promocional', optional: 'opsional', apply: 'Apliko', codeApplied: 'Kodi u aplikua',
      billingTitle: 'Të dhënat e faturimit (për faturën)', company: 'Kompania (opsionale)', taxId: 'NIPT/NUI (opsional)', address: 'Adresa', addressPh: 'Rruga, qyteti', country: 'Vendi',
      accept: 'Pranoj kontratën e shërbimit për {period}. Një kopje për periudhën e zgjedhur dërgohet me faturën.', payCard: 'Paguaj me kartë', payBank: 'Paguaj me transfertë bankare', redirecting: 'Po ridrejtohet…', preparing: 'Po përgatitet fatura…',
      errFields: 'Ju lutemi plotësoni adresën dhe vendin e faturimit.', errAccept: 'Ju lutemi pranoni kontratën e shërbimit për të vazhduar.', errNet: 'Gabim rrjeti — provoni sërish.', errGeneric: 'Diçka shkoi keq.',
      bankSent: 'Dërguam faturën dhe kontratën e shërbimit te {email}.', bankReady: 'Fatura dhe kontrata janë gati — shkarkojini më poshtë.', amount: 'Shuma', reference: 'Referenca (e detyrueshme)', due: 'Afati',
      dlInvoice: 'Fatura (PDF)', dlAgreement: 'Kontrata (PDF)', bankNote: 'Agjenti nis sapo ta konfirmojmë pagesën (zakonisht brenda një dite pune). Do të merrni email konfirmimi.',
      bankLabel: 'Banka', holder: 'Pronari i llogarisë', onePayment: 'një pagesë për periudhën e zgjedhur. Pa abonim automatik.',
    },
    contact: {
      title: 'Të kontaktojmë ne për ju?', intro: 'Do të hartojmë një prezantim të shkurtër bazuar te shërbimi juaj. Mund ta lexoni dhe redaktoni para se të dërgohet.', yourName: 'Emri ose kompania juaj', yourPhone: 'Numri juaj i telefonit',
      namePh: 'p.sh. Acme Consulting, ose Ana Hoxha', sigNote: 'I shtojmë këto të dhëna si nënshkrim që kompania të dijë kujt t’i përgjigjet.', write: 'Shkruaj mesazhin', review: 'Rishikoni dhe redaktoni mesazhin',
      sigHint: 'Emri dhe telefoni shtohen si nënshkrim, plus një link çregjistrimi me një klik për marrësin.', back: 'Kthehu', send: 'Dërgo email-in', sending: 'Po dërgohet…', working: 'Po punohet…',
      done: '✅ U krye — e kontaktuam në emrin tuaj. Do të merrni kopje të çdo përgjigjeje.', already: 'Tashmë i dërguar', alreadyText: 'E kemi kontaktuar tashmë {company} në emrin tuaj.', noEmail: 'Nuk ka email', noEmailText: 'Nuk kemi ende email kontakti për këtë kompani.',
    },
    feedback: {
      title: 'Si shkoi?', converted: 'U konvertua', convertedD: 'Ky kontakt u bë klient', relevant: 'Relevant', relevantD: 'Përputhje e mirë, ende në bisedë', noResponse: 'Pa përgjigje', noResponseD: 'E kontaktova, s’more asnjë përgjigje',
      notRelevant: 'Jo relevant', notRelevantD: 'Nuk përshtatet me shërbimin tim', thanks: 'Faleminderit! U ruajt: {label}. Kjo na ndihmon të gjejmë përputhje më të mira herën tjetër.', error: 'Diçka shkoi keq — provoni sërish.',
    },
  },
  unsub: { title: 'Çregjistrohuni nga email-et e ardhshme', text: 'Konfirmoni dhe nuk do ta kontaktojmë më kurrë këtë adresë.', btn: 'Po, çregjistromë', working: 'Po punohet…', done: 'U krye — nuk do të merrni më email nga ne.', error: 'Diçka shkoi keq — provoni sërish.', invalidTitle: 'Link i pavlefshëm', invalidText: 'Ky link çregjistrimi nuk është i vlefshëm. Përgjigjuni email-it dhe kërkoni të hiqeni — do ta bëjmë manualisht.' },
  ai: {
    outreachSystem: 'Shkruaj një email prezantimi biznesi, të shkurtër, profesional dhe jo-ngacmues, në {lang}, nga dërguesi te kompania marrëse. Bazohu VETËM te faktet e dhëna — mos shpik fakte për asnjërën palë. Përmend NJË arsye konkrete dhe të rëndësishme pse po kontaktohet KJO kompani (përdor "Why this company"). Mbaje nën 110 fjalë. MOS përfshi mbyllje/nënshkrim — shtohet veçmas.',
    followUpSystem: 'Shkruaj një email ndjekjeje shumë të shkurtër dhe të sjellshëm në {lang} (maks. 60 fjalë) për një kompani që nuk ka përgjigjur ndaj prezantimit të parë. Referoju shkurt email-it të parë, mos u shty, ofro një mënyrë të lehtë për të thënë jo. MOS përfshi mbyllje/nënshkrim.',
  },
}
