import { createClient } from '@supabase/supabase-js'

// Përdoret VETËM te dashboard (client-side), për Realtime. Është OPSIONAL: nëse
// variablat NEXT_PUBLIC_SUPABASE_* mungojnë, dashboard-i punon me polling çdo 8s.
// Anon key është publik nga dizajni; aktivizo RLS te çdo tabelë përpara se ta bësh online.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabaseBrowser = url && key ? createClient(url, key) : null
