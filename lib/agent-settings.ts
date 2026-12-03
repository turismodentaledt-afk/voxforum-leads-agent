import { prisma } from './prisma'

// Krijon rreshtin "singleton" nëse s'ekziston ende (hera e parë që ndizet sistemi).
// Fillon gjithmonë në testMode=true — default i sigurt.
export async function getAgentSettings() {
  return prisma.agentSettings.upsert({
    where: { id: 'singleton' },
    create: { id: 'singleton', testMode: true },
    update: {},
  })
}

export interface Flags {
  testMode: boolean
  testModeEmail?: string | null
  stopAllAgents: boolean
  stopAllSearch: boolean
  stopAllEmails: boolean
}

// ===== RREGULLAT E EMERGJENCËS — të vetmet vende ku përkufizohen (cron-et, motorët dhe porta e email-eve i përdorin) =====
// 🛑 Ndalo agjentët : asnjë cron/motor nuk punon fare (as kërkim, as email, as kujtesa).
// 🛑 Ndalo kërkimin : s'bëhen kërkime në SerpApi/AI; kujtesat e rinovimit mund të vazhdojnë.
// 🛑 Ndalo email-et : asnjë email automatik/drejt palëve të treta s'del (veprimet e sigurisë së llogarisë — reset/verifikim — lejohen).
export const canRunAgents = (s: Flags) => !s.stopAllAgents
export const canSearch = (s: Flags) => !s.stopAllAgents && !s.stopAllSearch
export const canSendEmails = (s: Flags) => !s.stopAllEmails
