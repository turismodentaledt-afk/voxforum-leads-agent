import { mockProvider } from './mock'
import { pokProvider, pokConfigured } from './pok'
import type { PaymentProvider } from './types'

// PAYMENT_PROVIDER = "pok" (production) | "mock" (testim) | (bosh = pa kartë, vetëm transfertë bankare)
export function getCardProvider(): PaymentProvider | null {
  const which = (process.env.PAYMENT_PROVIDER || '').toLowerCase()
  if (which === 'pok' && pokConfigured()) return pokProvider
  if (which === 'mock' && (process.env.NODE_ENV !== 'production' || process.env.ALLOW_MOCK_PAYMENTS === 'true')) return mockProvider
  return null
}

export function getProviderById(id: string): PaymentProvider | null {
  if (id === 'pok') return pokProvider
  if (id === 'mock') return getCardProvider()?.id === 'mock' ? mockProvider : null
  return null
}

export function cardPaymentsEnabled(): boolean {
  return getCardProvider() !== null
}
