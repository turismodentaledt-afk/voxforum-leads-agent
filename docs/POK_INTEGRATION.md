# Lidhja e POK Business (pagesa me kartë)

Gjithçka rreth pagesës është gati: faturë me numër vijues, kontratë, aktivizimi i qasjes, email me PDF.
**Të mbetet vetëm skedari `lib/providers/pok.ts`** — dy funksione që i plotëson sipas dokumentacionit tënd të POK.

## Si funksionon rrjedha (për ta kuptuar)
```
Klienti shtyp "Pay by card"
  → /api/billing/checkout krijon FATURËN (INV-2026-0001) + ruan pranimin e kontratës
  → provider.createCheckout()         <- E PLOTËSON TI (1)
  → klienti ridrejtohet te faqja e POK dhe paguan
  → POK thërret /api/webhooks/pok
  → provider.parseWebhook()           <- E PLOTËSON TI (2)
  → completeInvoicePayment()          (gati: verifikon shumën, aktivizon, dërgon kupon + kontratë PDF)
```

## Hapat
1. Në Vercel vendos: `PAYMENT_PROVIDER=pok`, `POK_BASE_URL`, `POK_KEY_ID`, `POK_KEY_SECRET`, `POK_WEBHOOK_SECRET`
   (emrat e variablave i ndryshon në `pok.ts` nëse POK i quan ndryshe). Fillo me mjedisin **staging/sandbox** të POK.
2. `createCheckout(input)` — hap `lib/providers/pok.ts` dhe ndiq TODO (1) dhe (2):
   - autentikohu te POK (siç thotë dokumentacioni),
   - krijo porosinë me **shumën** `input.invoice.grossCents` (në cent EUR; konverto nëse POK do euro me presje),
   - si **referencë/order id të tyre** dërgo `input.invoice.number` (p.sh. `INV-2026-0001`) — kështu webhook-u e njeh pagesën,
   - dërgo `input.successUrl`, `input.cancelUrl`, `input.webhookUrl` (në fushat përkatëse të POK),
   - kthe `{ url: <adresa e pagesës>, externalId: <id e porosisë te POK> }`.
3. `parseWebhook(rawBody, headers)` — TODO (3) dhe (4):
   - verifiko nënshkrimin/autenticitetin (HMAC me `POK_WEBHOOK_SECRET`, ose ri-pyet API-në e POK për statusin e porosisë — kjo e dyta është më e sigurt nëse s'ka nënshkrim),
   - kthe `{ valid: true, status: 'paid'|'failed'|'pending', invoiceNumber, externalId, paidCents }`.
   - **Mos ktheje kurrë `valid: true` pa verifikuar** — kushdo mund t'i dërgojë POST-in webhook-ut.
4. Te paneli i POK regjistro webhook URL: `https://DOMAIN-JOTE/api/webhooks/pok`.
5. Testo në sandbox të POK (shih `docs/TESTING.md`, pjesa "Kartë me POK").

## Rregulla të sigurisë që sistemi i zbaton vetë
- Pagesa e pamjaftueshme (`paidCents` < shuma e faturës) **nuk aktivizon** dhe të njofton si "critical".
- Webhook i përsëritur (POK shpesh ri-dërgon) **nuk e dyfishon** pagesën (reference unik `pok:<externalId>`).
- Fatura e anululuar (void) nuk pranon pagesë.

## Nëse POK s'ka webhook
Atëherë dërgo klientin te `successUrl` dhe në `parseWebhook`-un zëvendëso me një rrugë që **ri-pyet statusin** te POK
(thirrje server-to-server) para se të thërrasësh `completeInvoicePayment`. Mos u beso kurrë vetëm ridrejtimit të browser-it.
