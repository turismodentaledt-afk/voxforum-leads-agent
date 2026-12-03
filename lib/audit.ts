import { prisma } from './prisma'

export async function logAdminAction(action: string, detail: string) {
  await prisma.adminActionLog.create({ data: { action, detail } })
}
