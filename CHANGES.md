# Ndryshimet (siguri, kualifikim i zgjuar, dashboard i ri)

## Para deploy — E DETYRUESHME
1. Shto në Vercel: `APP_SECRET` (string i gjatë, i rastësishëm, p.sh. `openssl rand -hex 32`).
   Pa të përdoret `DASHBOARD_PASSWORD` si rezervë, por mos mbështetu te kjo.
2. Ekzekuto në Supabase SQL Editor pjesën e re në FUND të `schema-update.sql`
   (kolonat `idealCustomer`, `avoidTypes` + tabelat `SuppressedEmail`, `CandidateEvaluation`).
3. `npx prisma generate` dhe deploy.
4. Linqet e vjetra `?participant=ID` në email-et e dërguara më parë NUK punojnë më (qëllimisht) —
   e vetmja rrugë është token i nënshkruar. Dërgo email-e të rinj ose kopjo linkun nga dashboard (🔗).
5. Cookie-ja e vjetër e dashboard-it s'vlen: hyr sërish.

## Siguria
- `lib/auth-token.ts`: tokena HMAC me skadencë për portal, lead, unsubscribe, sesion dashboard.
- Dashboard: cookie e nënshkruar (jo fjalëkalimi), krahasim në kohë konstante.
- Feedback: POST (jo GET) — skanerët e email-it s'regjistrojnë më feedback të rremë.
- Escape HTML në çdo email; `safeHref` kundër `javascript:`.
- `/api/admin/*`: sekret i bosh nuk kalon më; krahasim konstant.
- Fshirë skedarët e dyfishuar `admin-*-route.ts`.

## Ligjshmëria / deliverability
- Çdo email drejt kompanisë ka çregjistrim 1-klik (footer + `List-Unsubscribe`).
- `SuppressedEmail`: kontrollohet para çdo dërgimi; përgjigje negative shtohet automatikisht.
- Pjesëmarrësi sheh dhe redakton draftin para dërgimit (preview → send).
- Follow-up ndalon kur ka përgjigje ose çregjistrim.

## Gjetja e zgjuar e klientëve (participants)
`lib/lead-finder.ts` + `lib/lead-qualifier.ts`:
discovery → filtra falas (emër, kategori=konkurrent, tashmë dërguar/vlerësuar) → snapshot i lehtë
i faqes → kualifikim AI me dëshmi (1 thirrje/6 kandidatë, score 0-100, prag 65) → kontakt vetëm
për fituesit → kujtesë (`CandidateEvaluation`).
- Profili tani ka `idealCustomer` + `avoidTypes` (nxirren nga AI, pjesëmarrësi i redakton te setup).
- Nëse AI s'është i arritshëm, s'dërgohet asgjë (0 lead > lead të rastit).
- Pragu: `MIN_SCORE` te `lib/lead-finder.ts`.
- Diagnostika e çdo run-i shfaqet te dashboard (Agent runs).

## Dashboard
`app/globals.css` (light/dark), sidebar, kartela statistikash (avg match score, reply rate),
score për lead, arsye konkrete, faqe të reja për login/feedback/kontakt/my-leads/setup.

## Ende pa bërë (rekomandohet)
SPF/DKIM/DMARC + warm-up, pëlqim para regjistrimit të zërit (te VoxForum), radhë punësh në vend të
cron sekuencial, Stripe, Sentry, teste, S3 për egress, RLS në Supabase për Realtime.
Sponsor Engine ende s'përdor kualifikuesin AI (mund të lidhet me `qualifyCandidates`).

---

# V3 — Produkt i pavarur (pa VoxForum), pagesë vjetore, çmim/promocion nga ti

## Si punon tani
1. Klienti hap faqen kryesore `/` (SQ/EN), përshkruan biznesin, vendos vendin/qytetin → regjistrohet.
   AI nxjerr profilin (industri, klient ideal, kush të shmanget). Llogaria është `pending_payment`:
   agjenti NUK punon dhe s'kushton asgjë deri sa të paguajë.
2. Paguan te `/renew` çmimin aktual (standard 600€ ose promo 500€ ose kod). **Pagesë një herë në vit**,
   jo abonim automatik — çmimi/promocioni kontrollohet nga ti sa herë rinovon.
3. Pagesa konfirmohet → `activateAccess` (lib/billing.ts): qasje 12 muaj, email mirëseardhjeje me link hyrjeje,
   agjenti fillon nesër. Rinovim para kohe SHTON 12 muaj mbi datën e mbarimit (s'humbet ditë).
4. Kujtesa rinovimi me email në 30 / 7 / 1 ditë; në mbarim agjenti ndalon dhe klienti merr link riaktivizimi.
5. VoxForum (LiveKit/egress) mbetet OPSIONAL: nëse s'e përdor, thjesht mos vendos ato variabla dhe webhooks.

## Pagesat (E RËNDËSISHME)
Stripe **nuk pranon biznese të regjistruara në Shqipëri** (verifikuar). Prandaj ka 2 mënyra, zgjidhet vetë:
- **Manuale (default):** klienti sheh `PAYMENT_INSTRUCTIONS` (IBAN/PayPal/çfarëdo) + referencë unike `LA-XXXXXXXX`;
  ti merr njoftim në dashboard dhe shtyp **Mark as paid** (Pricing & revenue, ose te klienti).
- **Stripe:** vendos `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`, webhook → `/api/webhooks/stripe`
  (event `checkout.session.completed`). Duhet entitet në vend të mbështetur.
- Alternativa pa entitet jashtë: Polar / Paddle / Lemon Squeezy (merchant of record) ose bankë/PayPal.
  `activateAccess` është e vetmja pikë ku lidhet çdo ofrues i ri.

## Variabla të reja (Vercel)
`APP_SECRET`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_BRAND_NAME` (emri i produktit),
`PAYMENT_INSTRUCTIONS` (tekst; përdor `{AMOUNT}` dhe `{REFERENCE}`), opsionale `STRIPE_SECRET_KEY`,
`STRIPE_WEBHOOK_SECRET`. `NEXT_PUBLIC_SUPABASE_*` tani janë opsionale (vetëm Realtime; ndryshe polling).

## SQL
Ekzekuto pjesën e re në fund të `schema-update.sql` (kolona `source/phone/signupPriceEur/promoCode`,
tabelat `PricingSettings`, `PromoCode`, `Payment`).

## Dashboard
Tab **Pricing & revenue**: çmimi standard, promocion (çmim, etiketë, datë mbarimi, ON/OFF), kode promocionale
(çmim, max përdorime, skadim), klientë që presin pagesën, historik pagesash, revenue total.
Lista e klientëve tregon `direct`, çmimin e paguar, ditët e mbetura, **Mark as paid** / **Renew +12m**.

## Ende duhet (jashtë kodit)
Rishikim ligjor i `/terms` (është template), SPF/DKIM/DMARC, email faturë/e-faturim sipas ligjit shqiptar,
email kujtese për regjistrime që s'përfunduan pagesën (jo ende).

---

# V4 — Llogari klienti me email + fjalëkalim (platformë standarde)

## Çfarë ka
- **Regjistrim** me fjalëkalim (min 10 karaktere, kontroll për fjalëkalime të zakonshme) → hyn automatikisht → paguan.
- **Login** `/login` (email + fjalëkalim), **Forgot password** `/forgot-password`, **Reset** `/reset-password` (link 1 orë, njëpërdorimshëm).
- **Verifikim emaili** (email me link; banner derisa të konfirmohet; nuk bllokon pagesën).
- **Dashboard klienti** `/my-leads` me navigim: Leads · Search settings · Plan & billing · Account. Faqja **Account**: profili, plani,
  ndrysho fjalëkalimin, kërkesë fshirjeje të dhënash.
- **Siguria:** scrypt me salt; rate-limit sipas IP dhe sipas email-it; mesazh i njëjtë për "email s'ekziston/fjalëkalim i gabuar";
  sesion me cookie httpOnly 30 ditë; ndryshimi i fjalëkalimit çon jashtë të gjitha pajisjet e tjera; email-i ekzistues nuk mund të "rimerret" nga forma publike.
- **Admini** (`/admin/login`, ndryshoi nga `/login`!): buton **✉️ Invite** për klientë pa fjalëkalim (p.sh. nga VoxForum), badge "no password".
  Hash-et e fjalëkalimeve nuk shkojnë kurrë te browser-i dhe nuk futen në backup.

## Linqet nga email-et
Mbeten si "magic link" i përkohshëm (30 ditë) — pa to, çdo buton në email do kërkonte login. Rruga normale është login. Linqet e veprimit
(feedback, "kontaktoje ti", çregjistrim) mbeten tokena të kufizuar vetëm për atë lead.

## Variabla / SQL
`SUPPORT_EMAIL` (opsionale, për kërkesën e fshirjes). Ekzekuto pjesën e re të `schema-update.sql`
(`passwordHash`, `emailVerifiedAt`, `lastLoginAt`, indeks `email`).

## Kufizime (të ndershme)
- Pa 2FA. Pa "hyr me Google". Verifikimi i emailit nuk është kusht për pagesë/përdorim.
- Një email = një grup kredencialesh (nëse ka dy regjistrime me të njëjtin email, ndajnë fjalëkalimin).
- Nuk e kam provuar me databazë dhe Resend reale; testet automatike mbulojnë vetëm fjalëkalimet, tokenat dhe çmimet.

---

# V5 — Gati për production: POK, faturë + kontratë PDF, periudha, cron i rifillueshëm

- **Pagesa:** kartë (POK, adapter te `lib/providers/pok.ts` — e plotëson ti) ose bankë. Stripe u hoq. Ofrues `mock` për testim të gjithë rrjedhës.
- **Bankë:** pasi klienti zgjedh, merr email me udhëzime + **faturë PDF** + **kontratë PDF** bashkëlidhur. Llogaritë bankare i vendos ti te dashboard (Billing settings).
- **Periudha:** klienti zgjedh nga periudhat që ti lejon (p.sh. 6/12/24 muaj); çmimi = çmimi vjetor × muaj ÷ 12. Kontrata dhe qasja ndjekin periudhën.
- **Fatura:** numërim vijues (INV-2026-0001), TVSH opsionale, "snapshot" i blerësit, pranim elektronik i kontratës (koha + IP). Pas pagese: kupon + kontratë me email.
- **Admin:** cilësimet e kompanisë, shablloni i kontratës, lista e faturave (PDF, Mark as paid, Void), setup checklist.
- **Production:** cron i rifillueshëm (çdo 10 min, secili klient 1 herë/ditë), rate-limit atomik, header-a sigurie, `/api/health`, 37 teste.


---

# V6 — Audit i plotë, hyrje e detyruar, gjuhë sipas vendit, dashboard i ri, Hobby

**Gabime të gjetura dhe rregulluara**
- **Hyrja nga email:** "Hap dashboard-in" tani çon te faqja e hyrjes (nuk ka më magic-link që hap të dhëna). "Kontaktoji ju për mua" kërkon hyrje dhe pronësi të lead-it.
- **Location:** vendi ishte tekst i lirë ("Shqipëri", "Gjermani") që i kalonte SerpApi → lokacione të panjohura. Tani zgjidhet nga lista (ISO), nxirren `gl`/`hl`, industritë përkthehen në gjuhën e vendit, qyteti i panjohur bie në kërkim në nivel vendi. Rrezja km nuk përdorej fare — u hoq nga logjika dhe mesazhet.
- **Gabimet e SerpApi** (kuota, çelës) kthehëshin si "0 rezultate" në heshtje; tani raportohen si gabim me shpjegim dhe ndalojnë kërkimin.
- **Modalitetet:** kujtesat e rinovimit/skadimit dërgoheshin te klientët edhe në TEST; email-et anashkalonin emergjencën në disa rrugë. Tani çdo email kalon nga `lib/mailer.ts` (TEST ridrejton, emergjenca bllokon, çregjistrimet respektohen) — me 11 teste.
- **Emergjenca:** rruga e butonit mund të krijonte rreshtin e cilësimeve me LIVE; rregullat tani janë të përbashkëta (`canRunAgents/canSearch/canSendEmails`) dhe rikontrollohen gjatë loop-it.
- Klient që skadonte merrte ende lead-e në të njëjtin run; rregulluar.
- Cron-i në Hobby: `*/10` do e dështonte deploy-in; tani zinxhir me cron ditor + "Ekzekuto tani".
- Rate-limit atomik, token portali i hequr, `emergency`/`toggle-mode` me validim.

**Gjuha sipas vendit** (EN/SQ/DE/IT): email-et, PDF-të (faturë + kontratë), arsyet e lead-eve (AI), draftet drejt kompanive dhe footer-i i çregjistrimit, faqet pas hyrjes dhe faqja e çregjistrimit ndjekin gjuhën e vendit të kërkimit (ose zgjedhjen e klientit).

**Dashboard i adminit** i ri në shqip: Përmbledhje ("Kërkon vëmendjen tënde"), Klientët (tabelë + detaje), Ekzekutimet, Faturimi (4 nën-tab-e), Sponsorët, Sistemi. Gabimet shpjegohen: çfarë ndodhi, pse, çfarë të bësh.
