import { PRODUCTS } from '../data/products.js'
import { PRICES } from '../data/prices.js'
import { PROMO } from '../data/promo.js'

const productById = new Map(PRODUCTS.map((product) => [product.id, product]))

function priceForId(priceId) {
  const price = PRICES[priceId]
  if (!Number.isSafeInteger(price) || price < 0) {
    throw new RangeError(`Missing or invalid price: ${priceId}`)
  }
  return price
}

function priceFor(product, option) {
  if (option?.priceId) return priceForId(option.priceId)
  if (Number.isSafeInteger(option?.price) && option.price >= 0) return option.price
  if (product.priceId) return priceForId(product.priceId)
  if (Number.isSafeInteger(product.price) && product.price >= 0) return product.price
  throw new RangeError(`Missing or invalid price for ${product.id ?? 'product'}.`)
}

function resolveProduct(line) {
  if (line?.product && typeof line.product === 'object') return line.product
  if (line?.productId && productById.has(line.productId)) return productById.get(line.productId)
  throw new TypeError('Cart lines must include a known product or productId.')
}

function isGiftLine(line) {
  return line?.isGift === true || line?.type === 'gift'
}

function isPackaged(line) {
  return line?.giftPackaging === true || line?.giftPackaged === true
}

function quantityOf(line) {
  const quantity = line?.quantity ?? line?.qty ?? 1
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new RangeError('Cart quantity must be an integer from 1 to 99.')
  }
  return quantity
}

function giftPackagingForLine(line) {
  return isPackaged(line) ? priceForId('giftPackaging') : 0
}

function productLineTotal(line) {
  const product = resolveProduct(line)
  return unitPrice(product, line.optionId) * quantityOf(line) + giftPackagingForLine(line)
}

function getTierValue(tier) {
  return typeof tier === 'number' ? tier : tier?.giftValue
}

function getGiftChoiceId(giftChoice) {
  return typeof giftChoice === 'string' ? giftChoice : giftChoice?.id
}

export function unitPrice(product, optionId) {
  if (!product || typeof product !== 'object') {
    throw new TypeError('A product is required to calculate its unit price.')
  }

  if (optionId !== undefined && optionId !== null) {
    const option = product.options?.find((item) => item.id === optionId)
    if (!option) throw new RangeError(`Unknown option "${optionId}" for ${product.id}.`)
    return priceFor(product, option)
  }

  if (product.options?.length) {
    const prices = product.options.map((option) => priceFor(product, option))
    return Math.min(...prices)
  }

  return priceFor(product)
}

export function lineTotal(line) {
  if (isGiftLine(line)) return 0
  return productLineTotal(line)
}

export function cartSubtotal(lines = []) {
  return lines.reduce((total, line) => total + lineTotal(line), 0)
}

export function qualifyingSubtotal(lines = []) {
  return cartSubtotal(lines)
}

export function currentTier(subtotal, promo = PROMO) {
  if (!promo.active) return null
  if (!Number.isSafeInteger(subtotal) || subtotal < 0) {
    throw new RangeError('Promo subtotal must be a non-negative safe integer.')
  }
  return [...promo.tiers]
    .sort((a, b) => a.min - b.min)
    .filter((tier) => tier.min <= subtotal)
    .at(-1) ?? null
}

export function nextTier(subtotal, promo = PROMO) {
  if (!promo.active) return null
  if (!Number.isSafeInteger(subtotal) || subtotal < 0) {
    throw new RangeError('Promo subtotal must be a non-negative safe integer.')
  }
  const next = [...promo.tiers]
    .sort((a, b) => a.min - b.min)
    .find((tier) => tier.min > subtotal)
  return next ? { ...next, amountNeeded: next.min - subtotal } : null
}

export function eligibleGifts(tier, promo = PROMO) {
  const giftValue = getTierValue(tier)
  if (!promo.active || !Number.isFinite(giftValue) || giftValue < 0) return []

  return promo.gifts
    .filter((gift) => gift.value <= giftValue)
    .map((gift) => {
      if (!gift.productId) return { ...gift, name: gift.name, options: [] }
      const product = productById.get(gift.productId)
      if (!product) throw new RangeError(`Unknown promo gift product: ${gift.productId}`)
      return {
        ...gift,
        name: product.name,
        image: gift.image ?? product.image,
        options: product.options ?? [],
      }
    })
}

export function cartTotals(lines = [], giftChoice = null) {
  const paidLines = lines.filter((line) => !isGiftLine(line))
  const productSubtotal = paidLines.reduce((total, line) => {
    const product = resolveProduct(line)
    return total + unitPrice(product, line.optionId) * quantityOf(line)
  }, 0)
  const giftPackaging = paidLines.reduce((total, line) => total + giftPackagingForLine(line), 0)
  const qualifyingTotal = productSubtotal + giftPackaging
  const tier = currentTier(qualifyingTotal)
  const choiceId = getGiftChoiceId(giftChoice)
  const selectedGift = tier
    ? eligibleGifts(tier).find((gift) => gift.id === choiceId) ?? null
    : null
  const optionId = giftChoice && typeof giftChoice === 'object'
    ? giftChoice.optionId
    : undefined

  if (selectedGift?.options.length && optionId && !selectedGift.options.some((option) => option.id === optionId)) {
    throw new RangeError(`Unknown option "${optionId}" for promo gift "${selectedGift.id}".`)
  }
  const giftLine = selectedGift
    ? {
        id: selectedGift.id,
        productId: selectedGift.productId ?? null,
        name: selectedGift.name,
        value: selectedGift.value,
        optionId: optionId ?? null,
        isGift: true,
        lineTotal: 0,
      }
    : null

  return {
    subtotal: qualifyingTotal,
    productSubtotal,
    giftPackaging,
    qualifyingSubtotal: qualifyingTotal,
    tier,
    nextTier: nextTier(qualifyingTotal),
    gift: giftLine,
    giftLine,
    total: qualifyingTotal,
  }
}

export function fromPrice(productOrProducts) {
  const products = Array.isArray(productOrProducts) ? productOrProducts : [productOrProducts]
  const prices = products.map((product) => unitPrice(product)).filter((price) => price > 0)
  return prices.length ? Math.min(...prices) : 0
}
