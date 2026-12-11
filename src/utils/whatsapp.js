import { PRODUCTS } from '../data/products.js'
import { SITE } from '../data/site.js'
import { cartTotals, lineTotal } from './pricing.js'
import { formatNaira } from './format.js'

const productById = new Map(PRODUCTS.map((product) => [product.id, product]))

function productForLine(line) {
  const product = line.product ?? productById.get(line.productId)
  if (!product) throw new TypeError('WhatsApp order lines must include a known product.')
  return product
}

function optionLabel(product, optionId) {
  return product.options?.find((option) => option.id === optionId)?.label ?? ''
}

export function buildOrderMessage({
  lines = [],
  deliveryMethod = 'delivery',
  customer = {},
  orderNote = '',
  giftChoice = null,
}) {
  const totals = cartTotals(lines, giftChoice)
  const itemLines = lines
    .filter((line) => !line.isGift && line.type !== 'gift')
    .map((line, index) => {
      const product = productForLine(line)
      const option = optionLabel(product, line.optionId)
      const quantity = line.quantity ?? line.qty ?? 1
      const packaged = line.giftPackaging || line.giftPackaged ? ' (gift packaged)' : ''
      const note = line.note ? `\n   Note: ${line.note}` : ''
      return `${index + 1}. ${product.name}${option ? ` - ${option}` : ''} x${quantity} = ${formatNaira(lineTotal(line))}${packaged}${note}`
    })

  const sections = [
    `Hello ${SITE.name}! I'd like to place an order:\n`,
    ...itemLines,
    `\nSubtotal: ${formatNaira(totals.subtotal)}`,
  ]

  if (totals.gift) {
    sections.push(`Ember gift: ${totals.gift.name} (FREE, worth up to ${formatNaira(totals.gift.value)})`)
  }
  sections.push(`Total: ${formatNaira(totals.total)}`)

  const address = deliveryMethod === 'pickup'
    ? 'Pickup at Olodo Bank, Ibadan'
    : `Delivery to: ${customer.address ?? ''}, ${customer.city ?? ''}`
  sections.push(
    `\n${address}`,
    `Name: ${customer.name ?? ''}`,
    `Phone: ${customer.phone ?? ''}`,
  )
  if (orderNote.trim()) sections.push(`Order note: ${orderNote.trim()}`)
  sections.push('\nPlease confirm availability. Thank you!')

  return sections.join('\n')
}

export function buildRecommendationMessage({
  name = '',
  city = '',
  budget = '',
  occasion = '',
  isGift = false,
  recipient = '',
  scentMoods = [],
  giftNote = '',
}) {
  const gift = isGift ? `Yes, for ${recipient || 'a recipient'}` : 'No'
  const moods = scentMoods.length ? scentMoods.join(', ') : 'Not sure'

  return [
    `Hello ${SITE.name}! I'd like a scent recommendation.`,
    '',
    `Name: ${name}`,
    `City: ${city}`,
    `Budget: ${budget}`,
    `Occasion: ${occasion}`,
    `Gift: ${gift}`,
    `Scent mood: ${moods}`,
    `Gift note idea: ${giftNote || '-'}`,
  ].join('\n')
}

export function whatsappUrl(message, number = SITE.whatsappNumber) {
  const normalizedNumber = String(number).replace(/\D/g, '')
  if (!normalizedNumber) throw new RangeError('A WhatsApp phone number is required.')
  return `https://wa.me/${normalizedNumber}?text=${encodeURIComponent(message)}`
}
