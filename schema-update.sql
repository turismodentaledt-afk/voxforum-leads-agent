-- ============================================================
-- Përditësim skeme: shto contractEndsAt te SponsorAccount +
-- krijo tabelën e re AgentSettings (test/live mode)
-- ============================================================

-- 1) SponsorAccount: shto fushën e re (e detyrueshme, prandaj
-- i japim një vlerë default fillestare vetëm për rreshtat
-- ekzistues, pastaj heqim default-in që kërkesat e reja të
-- duhet ta japin eksplicit)
ALTER TABLE "SponsorAccount"
  ADD COLUMN "contractEndsAt" TIMESTAMP(3) NOT NULL DEFAULT (now() + interval '1 year');

ALTER TABLE "SponsorAccount"
  ALTER COLUMN "contractEndsAt" DROP DEFAULT;

-- 2) AgentSettings: tabelë e re, singleton (1 rresht i vetëm)
CREATE TABLE "AgentSettings" (
  "id" TEXT NOT NULL DEFAULT 'singleton',
  "testMode" BOOLEAN NOT NULL DEFAULT true,
  "testModeEmail" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "AgentSettings_pkey" PRIMARY KEY ("id")
);

-- Krijo menjëherë rreshtin singleton, në TEST mode si default i sigurt
INSERT INTO "AgentSettings" ("id", "testMode") VALUES ('singleton', true);


-- ============================================================
-- Përditësim: siguri + kualifikim i zgjuar i lead-eve
-- ============================================================
ALTER TABLE "ServiceProfile" ADD COLUMN IF NOT EXISTS "idealCustomer" TEXT;
ALTER TABLE "ServiceProfile" ADD COLUMN IF NOT EXISTS "avoidTypes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

CREATE TABLE IF NOT EXISTS "SuppressedEmail" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "SuppressedEmail_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "SuppressedEmail_email_key" ON "SuppressedEmail"("email");

CREATE TABLE IF NOT EXISTS "CandidateEvaluation" (
  "id" TEXT NOT NULL,
  "participantId" TEXT NOT NULL,
  "website" TEXT NOT NULL,
  "companyName" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "verdict" TEXT NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "CandidateEvaluation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CandidateEvaluation_participantId_website_key" ON "CandidateEvaluation"("participantId","website");
CREATE INDEX IF NOT EXISTS "CandidateEvaluation_participantId_verdict_idx" ON "CandidateEvaluation"("participantId","verdict");


-- ============================================================
-- Përditësim: produkt i pavarur (regjistrim direkt + pagesa vjetore)
-- ============================================================
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'voxforum';
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "phone" TEXT;
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "signupPriceEur" INTEGER;
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "promoCode" TEXT;

CREATE TABLE IF NOT EXISTS "PricingSettings" (
  "id" TEXT NOT NULL DEFAULT 'singleton',
  "standardPriceEur" INTEGER NOT NULL DEFAULT 600,
  "promoPriceEur" INTEGER,
  "promoActive" BOOLEAN NOT NULL DEFAULT false,
  "promoLabel" TEXT,
  "promoEndsAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "PricingSettings_pkey" PRIMARY KEY ("id")
);
INSERT INTO "PricingSettings" ("id") VALUES ('singleton') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "PromoCode" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "priceEur" INTEGER NOT NULL,
  "maxUses" INTEGER,
  "uses" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3),
  "active" BOOLEAN NOT NULL DEFAULT true,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "PromoCode_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PromoCode_code_key" ON "PromoCode"("code");

CREATE TABLE IF NOT EXISTS "Payment" (
  "id" TEXT NOT NULL,
  "participantId" TEXT NOT NULL,
  "amountEur" INTEGER NOT NULL,
  "provider" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "promoCode" TEXT,
  "periodStart" TIMESTAMP(3) NOT NULL,
  "periodEnd" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Payment_reference_key" ON "Payment"("reference");
CREATE INDEX IF NOT EXISTS "Payment_participantId_idx" ON "Payment"("participantId");
CREATE INDEX IF NOT EXISTS "Payment_createdAt_idx" ON "Payment"("createdAt");

-- ============================================================
-- SIGURI (E DETYRUESHME PARA PRODUCTION): Row Level Security
-- Supabase ekspozon çdo tabelë të schema "public" përmes API-së me anon key (publike).
-- Pa RLS, KUSHDO me atë çelës mund të lexojë email-e, lead-e, pagesa. Prisma lidhet si
-- "postgres" (bypass RLS), ndaj aplikacioni vazhdon të punojë normalisht.
-- ============================================================
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE '\_prisma%' ESCAPE '\'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
END $$;
-- Pa asnjë policy => anon/authenticated s'lexojnë asgjë. Dashboard-i përdor polling (Realtime i çaktivizuar).


-- ============================================================
-- Llogari klienti: email + fjalëkalim
-- ============================================================
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "passwordHash" TEXT;
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3);
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "TrialParticipant_email_idx" ON "TrialParticipant"("email");


-- ============================================================
-- Faturim: fatura, kontrata, periudha, cilësime kompanie
-- ============================================================
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "billingCompany" TEXT;
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "billingAddress" TEXT;
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "billingTaxId" TEXT;
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "billingCountry" TEXT;
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "lastDailyProcessedAt" TIMESTAMP(3);

ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "months" INTEGER NOT NULL DEFAULT 12;
ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "invoiceId" TEXT;

CREATE TABLE IF NOT EXISTS "BillingSettings" (
  "id" TEXT NOT NULL DEFAULT 'singleton',
  "companyName" TEXT NOT NULL DEFAULT '',
  "legalAddress" TEXT NOT NULL DEFAULT '',
  "taxId" TEXT NOT NULL DEFAULT '',
  "email" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '',
  "website" TEXT NOT NULL DEFAULT '',
  "bankAccounts" JSONB NOT NULL DEFAULT '[]',
  "vatRate" INTEGER NOT NULL DEFAULT 0,
  "pricesIncludeVat" BOOLEAN NOT NULL DEFAULT true,
  "invoicePrefix" TEXT NOT NULL DEFAULT 'INV',
  "invoiceTitle" TEXT NOT NULL DEFAULT 'Proforma Invoice',
  "invoiceNotes" TEXT NOT NULL DEFAULT '',
  "allowedMonths" TEXT NOT NULL DEFAULT '12',
  "dueDays" INTEGER NOT NULL DEFAULT 7,
  "contractTemplate" TEXT NOT NULL DEFAULT '',
  "governingLaw" TEXT NOT NULL DEFAULT 'the laws of the Republic of Albania',
  "contractCity" TEXT NOT NULL DEFAULT 'Tirana',
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "BillingSettings_pkey" PRIMARY KEY ("id")
);
INSERT INTO "BillingSettings" ("id") VALUES ('singleton') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "Invoice" (
  "id" TEXT NOT NULL,
  "number" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "seq" INTEGER NOT NULL,
  "participantId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'issued',
  "method" TEXT NOT NULL,
  "provider" TEXT,
  "externalId" TEXT,
  "months" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'EUR',
  "grossCents" INTEGER NOT NULL,
  "netCents" INTEGER NOT NULL,
  "vatCents" INTEGER NOT NULL,
  "vatRate" INTEGER NOT NULL DEFAULT 0,
  "promoCode" TEXT,
  "reference" TEXT NOT NULL,
  "buyerName" TEXT NOT NULL,
  "buyerEmail" TEXT NOT NULL,
  "buyerCompany" TEXT,
  "buyerAddress" TEXT,
  "buyerTaxId" TEXT,
  "buyerCountry" TEXT,
  "termsAcceptedAt" TIMESTAMP(3),
  "termsAcceptedIp" TEXT,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  "dueAt" TIMESTAMP(3) NOT NULL,
  "paidAt" TIMESTAMP(3),
  "periodStart" TIMESTAMP(3),
  "periodEnd" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Invoice_number_key" ON "Invoice"("number");
CREATE UNIQUE INDEX IF NOT EXISTS "Invoice_year_seq_key" ON "Invoice"("year","seq");
CREATE INDEX IF NOT EXISTS "Invoice_participantId_idx" ON "Invoice"("participantId");
CREATE INDEX IF NOT EXISTS "Invoice_status_idx" ON "Invoice"("status");

-- RLS edhe për tabelat e reja (përsërit bllokun e RLS më lart ose ekzekutoje sërish):
ALTER TABLE "BillingSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Invoice" ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- Gjeografi e strukturuar + gjuha e klientit
-- ============================================================
ALTER TABLE "ServiceProfile" ADD COLUMN IF NOT EXISTS "countryCode" TEXT;
ALTER TABLE "ServiceProfile" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "ServiceProfile" ADD COLUMN IF NOT EXISTS "industriesLocal" JSONB;
ALTER TABLE "TrialParticipant" ADD COLUMN IF NOT EXISTS "locale" TEXT;

ALTER TABLE "AgentRun" ADD COLUMN IF NOT EXISTS "stats" JSONB;
