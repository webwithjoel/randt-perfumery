import assert from 'node:assert/strict'
import { PRODUCTS } from '../src/data/products.js'
import { cartSubtotal, cartTotals, currentTier, eligibleGifts, lineTotal, nextTier } from '../src/utils/pricing.js'
import { formatNaira } from '../src/utils/format.js'
import { buildOrderMessage, buildRecommendationMessage, whatsappUrl } from '../src/utils/whatsapp.js'

const products = new Map(PRODUCTS.map((product) => [product.id, product]))
const line = (productId, quantity = 1, optionId, giftPackaging = false) => ({
  productId,
  quantity,
  ...(optionId ? { optionId } : {}),
  ...(giftPackaging ? { giftPackaging: true } : {}),
})

const twoDearBody = line('dear-body', 2, 'strawberry')
assert.equal(lineTotal(twoDearBody), 9000)
assert.equal(lineTotal(line('dear-body', 2, 'strawberry', true)), 10000)
console.log(`Dear Body x2 Strawberry: ${formatNaira(lineTotal(twoDearBody))}; with gift packaging: ${formatNaira(lineTotal(line('dear-body', 2, 'strawberry', true)))}`)

const firstTierLines = [line('oud-mood'), line('betress', 1, 'coco')]
const firstTierTotal = cartSubtotal(firstTierLines)
const firstTier = currentTier(firstTierTotal)
const firstTierGifts = eligibleGifts(firstTier)
assert.equal(firstTierTotal, 34500)
assert.equal(firstTier.min, 20000)
assert.equal(firstTier.giftValue, 2000)
assert.equal(firstTierGifts[0].name, 'Mini perfume (our pick)')
assert.equal(nextTier(firstTierTotal).amountNeeded, 5500)
console.log(`Oud Mood + Betress Coco: ${formatNaira(firstTierTotal)}; tier ${firstTier.min}; gift ${firstTierGifts[0].name}; next ${formatNaira(nextTier(firstTierTotal).amountNeeded)} to ${formatNaira(nextTier(firstTierTotal).giftValue)} tier`)

const thirdTierLines = [line('club-de-nuit'), line('dear-body', 2, 'cucumber')]
const thirdTierTotal = cartSubtotal(thirdTierLines)
assert.equal(thirdTierTotal, 64000)
assert.equal(currentTier(thirdTierTotal).min, 60000)
assert.equal(currentTier(thirdTierTotal).giftValue, 5500)
assert.equal(nextTier(thirdTierTotal).amountNeeded, 6000)
console.log(`Club de Nuit + Dear Body x2: ${formatNaira(thirdTierTotal)}; tier ${formatNaira(currentTier(thirdTierTotal).min)}; next ${formatNaira(nextTier(thirdTierTotal).amountNeeded)}`)

const topTierTotal = cartSubtotal([line('detour')])
assert.equal(topTierTotal, 70000)
assert.equal(currentTier(topTierTotal).giftValue, 6500)
assert.ok(eligibleGifts(currentTier(topTierTotal)).some((gift) => gift.id === 'my-way-combo'))
console.log(`Detour: ${formatNaira(topTierTotal)}; top tier unlocked; My Way Combo eligible`)

const oilsLines = [
  line('exclusive-oils', 1, 'musk-tahara'),
  line('exclusive-oils', 2, 'oud-maracuja'),
]
const oilsTotal = cartSubtotal(oilsLines)
const oilsTotals = cartTotals(oilsLines)
assert.equal(oilsTotal, 12000)
assert.equal(oilsTotals.tier, null)
assert.equal(oilsTotals.nextTier.amountNeeded, 8000)
console.log(`Musk Tahara + Oud Maracuja x2: ${formatNaira(oilsTotal)}; no gift yet; ${formatNaira(oilsTotals.nextTier.amountNeeded)} to first tier`)

const packagedTotal = cartTotals([line('dear-body', 2, 'strawberry', true)])
assert.equal(packagedTotal.productSubtotal, 9000)
assert.equal(packagedTotal.giftPackaging, 1000)
assert.equal(packagedTotal.total, 10000)
assert.equal(cartTotals([line('detour')], { id: 'my-way-combo' }).gift?.lineTotal, 0)

const orderMessage = buildOrderMessage({
  lines: [line('dear-body', 2, 'strawberry', true)],
  deliveryMethod: 'delivery',
  customer: { name: 'Ada', phone: '08000000000', city: 'Ibadan', address: '12 Market Road' },
  orderNote: 'Please call before delivery.',
})
assert.match(orderMessage, /Subtotal: ₦10,000/)
assert.match(orderMessage, /Total: ₦10,000/)
assert.match(orderMessage, /gift packaged/)
assert.match(orderMessage, /Delivery to: 12 Market Road, Ibadan/)
assert.match(whatsappUrl(orderMessage), /^https:\/\/wa\.me\/2347032458657\?text=/)

const recommendationMessage = buildRecommendationMessage({
  name: 'Ada',
  city: 'Ibadan',
  budget: '₦15,000 to ₦30,000',
  occasion: 'Date night',
  isGift: true,
  recipient: 'Her',
  scentMoods: ['Sweet and fruity', 'Floral'],
  giftNote: 'A warm scent',
})
assert.match(recommendationMessage, /Gift: Yes, for Her/)
assert.match(recommendationMessage, /Scent mood: Sweet and fruity, Floral/)
assert.match(whatsappUrl(recommendationMessage), /%20/)

console.log('All pricing and WhatsApp examples passed.')
