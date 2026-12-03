import { NextRequest, NextResponse } from 'next/server'
import { isValidAdminSecret } from '@/lib/auth-token'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  const adminSecret = req.headers.get('x-admin-secret')
  if (!isValidAdminSecret(adminSecret)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { testMode, testModeEmail } = await req.json()

  const settings = await prisma.agentSettings.upsert({
    where: { id: 'singleton' },
    create: { id: 'singleton', testMode, testModeEmail },
    update: { testMode, ...(testModeEmail ? { testModeEmail } : {}) },
  })

  return NextResponse.json({ ok: true, settings })
}
