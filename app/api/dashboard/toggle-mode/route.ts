import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAgentSettings } from '@/lib/agent-settings'
import { logAdminAction } from '@/lib/audit'

// TEST: asnjë email automatik nuk shkon te klientët/kompanitë — të gjitha ridrejtohen te email-i i testit.
// LIVE: email-et shkojnë te marrësit e vërtetë. Zbatohet nga porta e email-eve (lib/mailer.ts), jo nga UI.
export async function POST(req: NextRequest) {
  const { testMode, testModeEmail } = await req.json().catch(() => ({}))
  if (typeof testMode !== 'boolean') return NextResponse.json({ error: 'Modaliteti nuk njihet.' }, { status: 400 })

  const current = await getAgentSettings()
  const email = String(testModeEmail || current.testModeEmail || '').trim()
  if (testMode && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: 'Për modalitetin TEST duhet një adresë email e vlefshme ku do t’i marrësh mesazhet e testit.' }, { status: 400 })
  }
  if (!testMode && (!process.env.RESEND_API_KEY || !process.env.AGENT_EMAIL_FROM)) {
    return NextResponse.json({ error: 'Nuk mund të kalosh në LIVE: email-et nuk janë konfiguruar (RESEND_API_KEY dhe AGENT_EMAIL_FROM te Vercel).' }, { status: 400 })
  }

  const settings = await prisma.agentSettings.update({ where: { id: 'singleton' }, data: { testMode, ...(email ? { testModeEmail: email } : {}) } })
  await logAdminAction('toggle_mode', testMode ? `TEST u aktivizua (email-et shkojnë te ${email})` : 'LIVE u aktivizua — email-et shkojnë te marrësit e vërtetë')
  return NextResponse.json({ ok: true, settings })
}
