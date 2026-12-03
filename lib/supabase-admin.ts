import { createClient } from '@supabase/supabase-js'

// VETËM server-side. service_role anashkalon RLS-në — s'përdoret KURRË në browser.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
