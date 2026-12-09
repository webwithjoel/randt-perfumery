import { MessageCircle } from 'lucide-react'
import { COPY } from '../../data/copy.js'
import { SITE } from '../../data/site.js'

export default function FloatingWhatsApp({ hidden = false }) {
  if (hidden) return null

  return (
    <a
      className="floating-whatsapp"
      href={SITE.whatsappUrl}
      aria-label={COPY.footer.floatingWhatsappLabel}
    >
      <MessageCircle size={23} strokeWidth={2} />
    </a>
  )
}
