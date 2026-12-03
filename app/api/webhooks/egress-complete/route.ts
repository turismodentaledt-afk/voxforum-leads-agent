import { NextRequest, NextResponse } from 'next/server'
import { verifyLiveKitWebhook } from '@/lib/livekit'
import { transcribeSpeakerAudio, extractServiceProfile } from '@/lib/groq'
import { fetchParticipantEmail } from '@/lib/voxforum-client'
import { decidePlanForParticipant } from '@/lib/plan'
import { notifyAdmin } from '@/lib/notify'
import { prisma } from '@/lib/prisma'
import { sendWelcomeEmail } from '@/lib/resend'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { signResetToken } from '@/lib/auth-token'
import { passwordFingerprint } from '@/lib/password'

// LiveKit e ndalon vetë Participant Egress kur personi largohet nga dhoma,
// dhe pas kësaj dërgon këtë webhook me linkun e skedarit audio TË PASTËR
// (vetëm zëri i atij personi — jo audio i përzier i gjithë dhomës).
export async function POST(req: NextRequest) {
  const body = await req.text()
  const authHeader = req.headers.get('Authorization')

  const event = await verifyLiveKitWebhook(body, authHeader)
  if (!event || event.event !== 'egress_ended') {
    return NextResponse.json({ ok: true }) // injorojmë çdo tjetër lloj eventi
  }

  const egressInfo = event.egressInfo
  const participantIdentity =
    egressInfo?.request?.case === 'participant' ? egressInfo.request.value.identity : undefined
  const fileResult = egressInfo?.fileResults?.[0]
  const bucket = process.env.SUPABASE_S3_BUCKET || 'speaker-recordings'

  // Bucket-i është privat, prandaj s'mund të bëjmë fetch() direkt mbi URL-në
  // e papërpunuar S3 (kthen "Access Denied", jo skedarin). Në vend të kësaj,
  // përdorim Supabase Storage API (service_role) për të gjeneruar një URL
  // të nënshkruar, të vlefshme përkohësisht, që fetch() mund ta shkarkojë.
  let fileUrl: string | undefined
  if (fileResult?.filename) {
    const { data, error } = await supabaseAdmin.storage
      .from(bucket)
      .createSignedUrl(fileResult.filename, 300) // 5 min, mjafton për transkriptim
    if (error) {
      console.error(`S'u krijua signed URL për ${fileResult.filename}:`, error.message)
    }
    fileUrl = data?.signedUrl
  }

  if (!participantIdentity || !fileUrl) {
    return NextResponse.json({ ok: true })
  }

  // Mbrojtje kundër dublikatëve: LiveKit ribën dërgimin e webhook-ut nëse
  // s'merr 200 (p.sh. gjatë një dështimi të përkohshëm më parë). Nëse ky
  // participant ekziston tashmë, s'rifillojmë pipeline-in (s'ridërgojmë
  // email mirëseardhjeje sërish).
  const existing = await prisma.trialParticipant.findUnique({
    where: { participantId: participantIdentity },
  })
  if (existing) {
    return NextResponse.json({ ok: true, skipped: 'participant already exists' })
  }

  // 1) Merr email-in — VoxForum PËRGJIGJET (nuk njofton vetë), siç u vendos.
  const voxforumData = await fetchParticipantEmail(participantIdentity)
  if (!voxforumData) {
    console.error(`S'u gjet email për participantId=${participantIdentity}`)
    return NextResponse.json({ ok: true })
  }

  // 2) Transkripton skedarin e pastër (vetëm ky person).
  const transcript = await transcribeSpeakerAudio(fileUrl)
  if (transcript.length < 50) {
    // Foli shumë pak — s'ka mjaftueshëm kontekst për një profil të sigurt.
    // Nuk hamendësojmë, thjesht s'e fusim në trial.
    return NextResponse.json({ ok: true, skipped: 'transcript too short' })
  }

  // 3) Nxjerr profilin e shërbimit + industritë relevante.
  const profile = await extractServiceProfile(transcript)
  if (profile.targetIndustries.length === 0) {
    return NextResponse.json({ ok: true, skipped: 'no confident industries extracted' })
  }

  // 4) Vendos planin — trial normal apo sponsor_included (shih lib/plan.ts,
  // pyetja jote për sponsorët).
  const planDecision = await decidePlanForParticipant(voxforumData.email)

  const participant = await prisma.trialParticipant.upsert({
    where: { participantId: participantIdentity },
    create: {
      participantId: participantIdentity,
      discussionSlug: voxforumData.discussionSlug,
      email: voxforumData.email,
      name: voxforumData.name,
      status: 'active',
      participantType: profile.participantType,
      // STUDENTËT s'kanë afat 30-ditor si biznes/freelancer — vazhdojnë
      // falas derisa vetë klikojnë "e gjeta" ose "ndalo" (shih
      // /api/leads/student-stop). Për "business" mbetet siç ishte.
      trialEndsAt: profile.participantType === 'student' ? new Date('2099-01-01') : (planDecision.trialEndsAt ?? new Date('2099-01-01')),
      serviceProfile: {
        create: {
          rawTranscript: transcript,
          serviceSummary: profile.serviceSummary,
          targetIndustries: profile.targetIndustries,
          idealCustomer: profile.idealCustomer || null,
          avoidTypes: profile.avoidTypes,
          location: '', // kërkohet ende nga pjesëmarrësi — shih shënim poshtë
        },
      },
    },
    update: {}, // nëse ekziston tashmë, s'e rikrijojmë
  })

  await prisma.subscription.upsert({
    where: { participantId: participantIdentity },
    create: { participantId: participantIdentity, plan: planDecision.plan, status: planDecision.plan },
    update: {},
  })

  await notifyAdmin(
    participantIdentity,
    'trial_started',
    'info',
    `${voxforumData.name} filloi ${planDecision.plan === 'sponsor_included' ? 'shërbimin (sponsor)' : 'trial-in 30-ditor'}.`
  )

  // Pjesëmarrësi nga VoxForum s'ka fjalëkalim: i dërgojmë linkun për ta vendosur (7 ditë), pastaj hyn dhe zgjedh vendin/qytetin.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  const token = await signResetToken(participantIdentity, passwordFingerprint(null), 7 * 86400)
  await sendWelcomeEmail({
    to: voxforumData.email, name: voxforumData.name, locale: 'en', summary: profile.serviceSummary,
    setPasswordUrl: `${appUrl}/reset-password?t=${encodeURIComponent(token)}`,
  })

  return NextResponse.json({ ok: true, participant: participant.id })
}
