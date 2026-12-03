import { redirect } from 'next/navigation'

// Rruga e vjetër (abonim 90€/muaj me aktivizim manual). Tani çdo pagesë/rinovim
// kalon te /renew me çmimin aktual — linqet e vjetra në email vazhdojnë të punojnë.
export default async function SubscribeInterestPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  redirect(`/renew${t ? `?t=${encodeURIComponent(t)}` : ''}`)
}
