# Deploy në production (Vercel + Supabase) — i përshtatur për planin HOBBY

## ⚠️ Para se të nisësh: Hobby dhe përdorimi komercial
Sipas kushteve të Vercel, plani **Hobby është për përdorim personal, jo-komercial**. Një platformë që merr para nga klientë
është përdorim komercial — për ta lëshuar zyrtarisht me klientë që paguajnë, kalo në **Vercel Pro** (20$/muaj). Kodi punon njësoj në të dyja planet;
në Pro mund të vendosësh cron më të shpeshtë, por s'është e nevojshme (shih më poshtë). Për testim/staging Hobby është plotësisht në rregull.

## Çfarë është optimizuar për limitet e Hobby (verifikuar me dokumentacionin e Vercel)
| Limiti i Hobby | Si e trajton sistemi |
|---|---|
| Cron: **vetëm 1 herë në ditë**, saktësia ±1 orë (shprehje si `*/10` e **dështojnë deploy-in**) | `vercel.json` ka vetëm 2 cron-e ditorë (`0 6 * * *` klientët, `0 9 * * *` sponsorët). Secili fillon një **zinxhir**: përpunon sa mban në ~150s, pastaj thërret veten për grupin tjetër (`after()`), deri sa mbarojnë të gjithë. |
| Funksion maksimumi **300s** | Çdo thirrje ka buxhet kohe: nuk nis klient të ri pas 150s dhe ndalon kërkimin me qetësi në 250s. Klienti i ndërprerë nuk humbet: rifillohet në thirrjen e radhës (kandidatët e vlerësuar ruhen). |
| Orë funksioni / thirrje të kufizuara | Dashboard-i bën **1 thirrje** (`/api/dashboard/snapshot`) çdo 45s dhe vetëm kur skeda është e dukshme; lead-et e klientit ngarkohen vetëm kur e hap. Rreshtat e klientëve nuk ngarkojnë tekstet e lead-eve. |
| Pa radhë punësh (queues) | Çdo klient "merret" atomikisht 1 herë në ditë UTC; thirrjet paralele s'krijojnë dublikime. |

**Nëse zinxhiri ndërpritet** (rrallë): shtyp **Ekzekuto tani** te dashboard → Përmbledhje/Ekzekutimet; ose klientët e mbetur përpunohen në cron-in e nesërm.
Kapaciteti i përafërt: ~4–8 klientë për thirrje × zinxhir deri 60 thirrje → qindra klientë në ditë.

## Kërkesa
- Supabase (Postgres) — aktivizo **backup-et**.
- Resend me domen të verifikuar (SPF + DKIM + DMARC) + domen inbound për përgjigjet.
- Groq, SerpApi, (POK kur të jetë gati).

## Hapat
1. **Databaza (Supabase):** SQL Editor → ekzekuto `schema-update.sql` plotësisht (idempotent; RLS është në fund). Përdor "Transaction pooler" (porti 6543) si `DATABASE_URL` me `?pgbouncer=true&connection_limit=1`.
2. **Vercel:** Import repo-n → Environment Variables sipas `.env.example`. Për staging: `PAYMENT_PROVIDER=mock` + `ALLOW_MOCK_PAYMENTS=true`; në production real: `pok`.
3. **Domeni:** `NEXT_PUBLIC_APP_URL=https://domeni-yt` (https). Redeploy pas ndryshimit.
4. **Resend webhook:** `https://DOMAIN/api/webhooks/resend-inbound` (event `email.received`) + `RESEND_WEBHOOK_SECRET`.
5. **POK:** `docs/POK_INTEGRATION.md`; webhook `https://DOMAIN/api/webhooks/pok`.
6. **Admini:** `https://DOMAIN/admin/login` → Faturimi → "Kompania & bankat" (emri, NIPT, adresa, llogaritë) dhe "Çmimet & kodet".
7. **Monitor:** `https://DOMAIN/api/health` te UptimeRobot (falas).
8. Kalo `docs/TESTING.md` (pjesa 9 = checklist) para se të fikësh modalitetin TEST.

## Operimi i përditshëm
- **Përmbledhje**: "Kërkon vëmendjen tënde" liston gjithçka që duhet veprim (gabime të shpjeguara në shqip, pagesa në pritje, skadime).
- **Ekzekutimet**: çdo kërkim me përmbledhje të lexueshme (sa kompani u gjetën, pse u refuzuan).
- **Faturimi**: pagesë bankare e shihni në llogari → "Shëno si paguar" (aktivizon + dërgon kuponin dhe kontratën).
- **Sistemi**: modaliteti TEST/LIVE, butonat e emergjencës, lista e konfigurimit, historiku.

## Kufizime të njohura
- Pa Sentry; përdor Vercel Logs + njoftimet e adminit (gabimet shpjegohen në dashboard).
- Faturat që gjenerohen janë **proforma/kupona**; fatura fiskale (fiskalizimi) lëshohet nga sistemi yt kontabël.
- Faqet para hyrjes (faqja kryesore, login) janë në shqip/anglisht; pas hyrjes gjithçka ndjek gjuhën e klientit (EN/SQ/DE/IT). Mesazhet e gabimeve nga serveri te klienti janë në anglisht.
