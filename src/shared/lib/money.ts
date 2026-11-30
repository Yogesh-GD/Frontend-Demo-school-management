/** Convert major currency units to integer minor units before arithmetic. */
export function toMinorUnits(amount: number): number {
  if (!Number.isFinite(amount)) throw new Error('Enter a valid money amount.')
  return Math.round((amount + Number.EPSILON) * 100)
}

export function fromMinorUnits(amount: number): number {
  return amount / 100
}

export function sumMoney(amounts: readonly number[]): number {
  return fromMinorUnits(amounts.reduce((total, amount) => total + toMinorUnits(amount), 0))
}

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
