// Llogaritje të pastra (pa DB) — të testueshme. Të gjitha shumat në cent (Int).

// Çmimi për një periudhë = çmimi vjetor * muaj / 12 (në euro të plota, e rrumbullakuar).
export function priceForMonths(yearlyPriceEur: number, months: number): number {
  return Math.max(1, Math.round((yearlyPriceEur * months) / 12))
}

export interface Amounts {
  grossCents: number
  netCents: number
  vatCents: number
}

// includesVat=true: çmimi që sheh klienti përfshin TVSH-në (neto = bruto / (1+r)).
// includesVat=false: TVSH shtohet sipër çmimit.
export function splitAmounts(priceEur: number, vatRate: number, includesVat: boolean): Amounts {
  const base = Math.round(priceEur * 100)
  if (!vatRate || vatRate <= 0) return { grossCents: base, netCents: base, vatCents: 0 }
  if (includesVat) {
    const net = Math.round(base / (1 + vatRate / 100))
    return { grossCents: base, netCents: net, vatCents: base - net }
  }
  const vat = Math.round((base * vatRate) / 100)
  return { grossCents: base + vat, netCents: base, vatCents: vat }
}

export function formatMoney(cents: number, currency = 'EUR'): string {
  const sym = currency === 'EUR' ? '€' : `${currency} `
  return `${sym}${(cents / 100).toFixed(2)}`
}

// Shton muaj kalendarike (30 Jan + 1 muaj = 28/29 Shk, jo 2 Mars).
export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime())
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, lastDay))
  return d
}

export function invoiceNumber(prefix: string, year: number, seq: number): string {
  return `${(prefix || 'INV').replace(/[^A-Za-z0-9-]/g, '')}-${year}-${String(seq).padStart(4, '0')}`
}
