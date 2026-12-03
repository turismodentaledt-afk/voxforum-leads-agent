import { NextRequest, NextResponse } from 'next/server'
import { CUSTOMER_COOKIE } from '@/lib/customer-auth'

export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL('/login', req.url), 303)
  res.cookies.delete(CUSTOMER_COOKIE)
  return res
}
