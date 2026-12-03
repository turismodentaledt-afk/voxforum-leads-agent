import { NextResponse } from 'next/server'
import { loadSnapshot } from '@/lib/dashboard-data'

export async function GET() {
  return NextResponse.json(await loadSnapshot())
}
