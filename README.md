# Leads Agent

Platformă SaaS: klienti regjistrohen me email + fjalëkalim, paguan një herë për periudhën e zgjedhur (kartë me POK ose transfertë bankare me faturë + kontratë PDF),
dhe agjenti AI gjen çdo ditë deri në 3 kompani me interes real për shërbimin e tyre.

| Dokument | Çfarë ka |
|---|---|
| `docs/DEPLOY.md` | Deploy në Vercel + Supabase, cron, webhooks, operimi |
| `docs/TESTING.md` | Si testohet gjithçka, hap pas hapi, + checklist para LIVE |
| `docs/POK_INTEGRATION.md` | Si e plotëson `lib/providers/pok.ts` me API-n e POK |
| `docs/INTEGRATION_VOXFORUM.md` | (Opsional) integrimi i vjetër me diskutimet e VoxForum |
| `CHANGES.md` | Historiku i ndryshimeve |
| `.env.example` | Të gjitha variablat |

## Komanda
```bash
npm install        # edhe prisma generate
npm test           # 88 teste automatike
npm run typecheck
npm run build
npm run dev
```

## Struktura kryesore
- `app/` — faqet: `/` (regjistrim), `/login`, `/my-leads`, `/renew`, `/account`, `/admin/login`, `/dashboard`
- `lib/lead-finder.ts`, `lib/lead-qualifier.ts` — gjetja dhe kualifikimi i zgjuar i klientëve
- `lib/billing.ts`, `lib/invoices.ts`, `lib/pdf/*` — aktivizim, faturë, kontratë PDF
- `lib/providers/*` — pagesa me kartë (`pok.ts` për t'u plotësuar, `mock.ts` për testim)
- `schema-update.sql` — SQL për Supabase (idempotent)
