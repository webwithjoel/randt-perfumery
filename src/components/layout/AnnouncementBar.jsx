import { PROMO } from '../../data/promo.js'
import { COPY } from '../../data/copy.js'

export default function AnnouncementBar() {
  if (!PROMO.active) return null

  return (
    <a className="announcement-bar" href="#ember-offer">
      {COPY.announcement}
    </a>
  )
}
