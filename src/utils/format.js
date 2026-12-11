const nairaFormatter = new Intl.NumberFormat('en-NG', {
  maximumFractionDigits: 0,
})

export function formatNaira(amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError('Naira amounts must be non-negative safe integers.')
  }
  return `₦${nairaFormatter.format(amount)}`
}
