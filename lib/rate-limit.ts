import { prisma } from './prisma'

interface RateLimitResult {
  allowed: boolean
  remaining: number
}

// Dritare fikse, ATOMIKE: një INSERT ... ON CONFLICT në një deklaratë të vetme — dy kërkesa
// paralele s'mund ta kalojnë më kufirin (më parë: find -> update, me "race condition").
// Nëse dritarja ka skaduar, numërimi rifillon nga 1. "allowed" = count <= limit.
export async function checkRateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const windowSeconds = Math.max(1, Math.round(windowMs / 1000))
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitEntry" ("id", "key", "count", "windowStart")
    VALUES (gen_random_uuid()::text, ${key}, 1, now())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitEntry"."windowStart" < now() - make_interval(secs => ${windowSeconds})
        THEN 1 ELSE "RateLimitEntry"."count" + 1 END,
      "windowStart" = CASE
        WHEN "RateLimitEntry"."windowStart" < now() - make_interval(secs => ${windowSeconds})
        THEN now() ELSE "RateLimitEntry"."windowStart" END
    RETURNING "count"
  `
  const count = Number(rows[0]?.count ?? 1)
  return { allowed: count <= limit, remaining: Math.max(0, limit - count) }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || 'unknown'
}
