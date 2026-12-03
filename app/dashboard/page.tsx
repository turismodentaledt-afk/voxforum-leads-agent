import DashboardClient from './DashboardClient'
import { loadSnapshot } from '@/lib/dashboard-data'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  return <DashboardClient initial={JSON.parse(JSON.stringify(await loadSnapshot()))} />
}
