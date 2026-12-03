import { NextRequest, NextResponse } from 'next/server'
import { verifySessionToken } from '@/lib/auth-token'

// Mbron /dashboard dhe /api/dashboard. Cookie-ja mban një TOKEN të nënshkruar
// me skadencë (jo fjalëkalimin e papërpunuar si më parë) — nëse cookie rrjedh
// ose shihet, nuk zbulon fjalëkalimin dhe skadon vetë pas 30 ditësh.
export async function middleware(req: NextRequest) {
  const cookie = req.cookies.get('dashboard_session')?.value
  let isAuthed = false
  try {
    isAuthed = !!(await verifySessionToken(cookie))
  } catch {
    isAuthed = false // APP_SECRET/DASHBOARD_PASSWORD mungon -> asnjë akses
  }

  if (isAuthed) return NextResponse.next()

  if (req.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  return NextResponse.redirect(new URL('/admin/login', req.url))
}

export const config = {
  matcher: ['/dashboard/:path*', '/api/dashboard/:path*'],
}
