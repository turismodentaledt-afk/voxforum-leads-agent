import { NextResponse } from 'next/server'
import { loadCustomers } from '@/lib/dashboard-data'

export async function GET() {
  return NextResponse.json(await loadCustomers())
}
