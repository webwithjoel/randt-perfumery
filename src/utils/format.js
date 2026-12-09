const nairaFormatter = new Intl.NumberFormat('en-NG', {
  maximumFractionDigits: 0,
})

export function formatNaira(amount) {
  return `₦${nairaFormatter.format(amount)}`
}
