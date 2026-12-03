import { describe, it, expect } from 'vitest'
import { priceForMonths, splitAmounts, addMonths, invoiceNumber, formatMoney } from '@/lib/invoice-calc'

describe('period pricing', () => {
  it('scales the yearly price by months', () => {
    expect(priceForMonths(600, 12)).toBe(600)
    expect(priceForMonths(600, 6)).toBe(300)
    expect(priceForMonths(500, 24)).toBe(1000)
    expect(priceForMonths(500, 1)).toBe(42)
  })
})

describe('VAT split', () => {
  it('no VAT', () => expect(splitAmounts(500, 0, true)).toEqual({ grossCents: 50000, netCents: 50000, vatCents: 0 }))
  it('price includes 20% VAT', () => {
    const a = splitAmounts(600, 20, true)
    expect(a.grossCents).toBe(60000)
    expect(a.netCents).toBe(50000)
    expect(a.vatCents).toBe(10000)
    expect(a.netCents + a.vatCents).toBe(a.grossCents)
  })
  it('VAT added on top', () => {
    const a = splitAmounts(500, 20, false)
    expect(a).toEqual({ grossCents: 60000, netCents: 50000, vatCents: 10000 })
  })
  it('always adds up (rounding)', () => {
    for (const price of [99, 333, 501, 777]) {
      const a = splitAmounts(price, 20, true)
      expect(a.netCents + a.vatCents).toBe(a.grossCents)
    }
  })
})

describe('dates and numbers', () => {
  it('adds calendar months without overflow', () => {
    expect(addMonths(new Date('2026-01-31T00:00:00Z'), 1).toISOString().slice(0, 10)).toBe('2026-02-28')
    expect(addMonths(new Date('2026-03-15T00:00:00Z'), 12).toISOString().slice(0, 10)).toBe('2027-03-15')
    expect(addMonths(new Date('2026-11-30T00:00:00Z'), 3).toISOString().slice(0, 10)).toBe('2027-02-28')
  })
  it('formats invoice numbers', () => {
    expect(invoiceNumber('INV', 2026, 7)).toBe('INV-2026-0007')
    expect(invoiceNumber('A/B c', 2026, 12)).toBe('ABc-2026-0012')
  })
  it('formats money', () => expect(formatMoney(60000)).toBe('€600.00'))
})
