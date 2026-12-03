import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL('/admin/login', req.url), 303)
  res.cookies.delete('dashboard_session')
  res.cookies.delete('dashboard_auth') // cookie e vjetër (para tokenave)
  return res
}
