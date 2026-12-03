# Si ta testosh (nga e para deri te pagesa)

## 0. Teste automatike (1 minutë)
```bash
npm install
npm test          # 88 teste: çmime, TVSH, periudha, PDF, tokena, fjalëkalime, pagesa, porta e email-eve (TEST/LIVE/emergjencë), location, gjuhët, gjetja e lead-eve
npm run typecheck
npm run build
```

## 1. Ngritja lokale
1. `cp .env.example .env.local` dhe plotëso (për lokal mjafton: DATABASE_URL, APP_SECRET, DASHBOARD_PASSWORD, CRON_SECRET,
   NEXT_PUBLIC_APP_URL=http://localhost:3000, GROQ_API_KEY, SERPAPI_KEY, RESEND_API_KEY, AGENT_EMAIL_FROM, PAYMENT_PROVIDER=mock).
2. Databaza: në Supabase SQL Editor ekzekuto `schema-update.sql` (nga lart poshtë; është idempotent).
3. `npm run dev`
4. Hap `/admin/login` → dashboard. Te **Pricing & revenue → Billing settings** vendos: emrin e kompanisë, adresën, NIPT,
   email, **një llogari bankare testi**, periudhat (p.sh. `6,12`), Save. Kontrollo "Setup checklist" lart: duhet të mbetet pa gabime kritike.
5. **Rëndësishme për testim:** në dashboard ndiz **TEST mode** (butoni LIVE/TEST) me email-in tënd — kështu asnjë email nuk shkon te palë të treta.

## 2. Regjistrimi i klientit
- Hap `/` → plotëso formën (përshkrim biznesi ≥ 40 karaktere, vend, qytet, fjalëkalim 10+). Duhet të të çojë te `/renew`.
- Provo gabimet: fjalëkalim i shkurtër, e njëjta email dy herë (duhet "account already exists"), pa checkbox-in e kushteve.
- Kontrollo email-in e verifikimit (link → "Email confirmed").
- Dil (Log out) dhe hyr te `/login`. Provo "Forgot password" dhe vendos fjalëkalim të ri.

## 3. Çmimet dhe promocionet
- Te Pricing vendos promo 500 (ON, etiketë "Test", data e sotme + 7). Rifresko `/` → çmimi 500 me 600 të kryqëzuar.
- Krijo kod `TEST400` (çmim 400, max 1 përdorim). Te `/renew` shkruaj kodin → 400. Provo kod të gabuar / të përdorur.
- Zgjidh periudhë 6 muaj: çmimi duhet të jetë gjysma.

## 4. Pagesë me bankë (fatura + kontrata)
1. Te `/renew`: plotëso adresën + vendin, tick kushtet, shtyp **Pay by bank transfer**.
2. Duhet të shohësh llogaritë bankare, shumën, referencën `INV-YYYY-0001` dhe afatin. Email-i vjen me **2 PDF** (faturë + kontratë).
   Hapi PDF-të: kontrollo emrat (me ë/ç), shumën, TVSH-në, llogaritë, periudhën, nënshkrimin elektronik.
3. Dashboard → Pricing & revenue → **Invoices**: fatura "issued". Shtyp **Mark as paid**.
4. Rezultati i pritur: fatura "paid"; klienti "active" me datën e mbarimit sipas periudhës; email "Welcome" me **receipt + agreement** PDF.
5. Rinovim: te `/renew` bëj sërish pagesë → data e re = data e vjetër + periudha (pa humbur ditë).
6. "Void": krijo faturë dhe anuloje; provo të bësh "Mark as paid" mbi të (duhet të refuzohet).

## 5. Pagesë me kartë — simulim (pa POK)
- Me `PAYMENT_PROVIDER=mock`, te `/renew` shfaqet **Pay by card** → faqe "TEST PAYMENT PAGE". Shtyp "Simulate successful payment":
  → kthehesh te `/renew?paid=1`, klienti bëhet active, vjen email me PDF. Shtyp "Cancel": asgjë nuk aktivizohet.

## 6. Kartë me POK (sandbox)
Ndiq `docs/POK_INTEGRATION.md`. Teste të detyrueshme:
- pagesë e suksesshme → klient aktiv + email me PDF;
- pagesë e dështuar/anuluar → klienti mbetet "awaiting payment";
- **webhook i dërguar dy herë** → vetëm 1 pagesë/1 aktivizim;
- webhook me nënshkrim të gabuar → refuzohet (400);
- shumë më e vogël se fatura → NUK aktivizohet, ke njoftim "critical".

## 7. Agjenti (gjetja e klientëve)
- Me klientin aktiv, thirr cron-in me dorë:
  `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/daily-leads`
- Dashboard → **Agent runs**: hap run-in dhe lexo "Pipeline summary" (sa u gjetën, sa u refuzuan e pse).
- Në TEST mode email-i me leads vjen te ti. Kontrollo: score, arsyeja konkrete, butoni "Contact them for me" (preview → edit → send).
- Ri-thirre cron-in: klienti NUK përpunohet dy herë të njëjtën ditë (`pendingToday` bëhet 0).
- **Kalibrimi:** nëse sheh shumë pak lead → ule `MIN_SCORE` (lib/lead-finder.ts, default 65) me 5; nëse sheh lead të dobëta → ngrite.

## 9. Para se të kalosh LIVE
- [ ] `PAYMENT_PROVIDER=pok` (jo mock), POK në production, webhook i regjistruar
- [ ] RLS i ndezur (fundi i schema-update.sql), backup i Supabase aktiv
- [ ] SPF/DKIM/DMARC për domenin e Resend; një email real testi arrin në Inbox (jo spam)
- [ ] Billing settings të plota (NIPT, adresë, llogari bankare reale); kontrata/faturat rishikuar nga jurist/kontabilist
- [ ] TEST mode i fikur vetëm pasi gjithçka lart është kontrolluar
- [ ] `/api/health` shtuar në një monitor (UptimeRobot)


## 10. Provat shtesë (modalitetet, emergjenca, gjuha, location)

**TEST kundrejt LIVE** (Sistemi → Modaliteti):
1. Në TEST, thirr cron-in (ose "Ekzekuto tani"): email-i me kontakte vjen te **adresa jote e testit**, me kutinë portokalli "MODALITET TEST — do t'i shkonte …". Klienti i vërtetë nuk merr asgjë.
2. Te Ekzekutimet hap run-in: duhet të shkruajë "Email-i u ridrejtua te email-i i testit (modalitet TEST)".
3. "Kontaktoji ju për mua" në TEST: email-i drejt kompanisë shkon te testi (jo te kompania).
4. Kalo në LIVE vetëm kur gjithçka është në rregull; konfirmimi të kërkon sigurinë. Në LIVE email-et shkojnë te marrësit.

**Butonat e emergjencës** (Sistemi):
- *Ndalo email-et*: ri-thirr "Ekzekuto tani" → kontaktet ruhen në dashboard, por asnjë email s'del (Ekzekutimet: "NUK u dërgua (bllokuar)"). Provo "Kontaktoji ju për mua": mesazh që email-et janë të pauzuara. Reset fjalëkalimi duhet të punojë ende.
- *Ndalo kërkimin*: "Ekzekuto tani" → run-et kalohen ("Kërkimi u kalua"), s'harxhohet SerpApi/AI; kur e fik, klientët përpunohen.
- *Ndalo agjentët*: asgjë nuk xhiron; banner i kuq lart në dashboard.

**Gjuha sipas vendit:**
1. Krijo klient me vend **Germany** → email-et, PDF-të (faturë + kontratë), arsyet e kontakteve dhe draftet e email-eve drejt kompanive vijnë **në gjermanisht**. Italy → italisht. Albania/Kosovo → shqip. Vendet e tjera → anglisht.
2. Te Cilësimet e kërkimit zgjidh gjuhën manualisht (p.sh. vend Germany por gjuhë Shqip) → gjithçka ndjek zgjedhjen.
3. Link-u i çregjistrimit në email-in drejt kompanisë hapet në gjuhën e kompanisë.

**Location:** zgjidh vendin nga lista dhe një qytet të pasaktë ("Xyzzyville") → Ekzekutimet tregon "Qyteti … nuk u njoh nga Google; kërkimi u bë në nivel vendi", dhe sistemi prapë gjen kompani. Lëre qytetin bosh → kërkon në qytetet kryesore të vendit.

**Hyrja nga email:** klik "Hap dashboard-in" në çdo email → hapet faqja e hyrjes (jo të dhënat). Pas hyrjes kthehet te faqja e duhur. Linku "Kontaktoji ju për mua" kërkon gjithashtu hyrje.
