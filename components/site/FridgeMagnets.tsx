import { fridgeMagnets } from '@/lib/site-content'
import { REGIONS } from '@/lib/regions'

// AR fridge magnets: priced here, ordered by enquiry (no online checkout yet).
// Australia only, like the frame. Safe to render from Client Components.
export function FridgeMagnets({ className = '' }: { className?: string }) {
  const { whatsappNumber, phone } = REGIONS.au.contact
  const enquire = (item: string) =>
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi! I'd like to order ${item}.`)}`

  return (
    <div className={`rounded-3xl border border-cream/15 bg-green-mid/30 p-6 sm:p-8 ${className}`}>
      <p className="text-xs font-semibold uppercase tracking-widest text-gold-brand">New</p>
      <h3 className="mt-2 font-display text-2xl text-cream">AR Fridge Magnets</h3>
      <p className="mt-2 text-sm leading-relaxed text-cream/70">{fridgeMagnets.description}</p>

      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {fridgeMagnets.options.map((o) => (
          <li key={o.name}>
            <a
              href={enquire(`${o.name} ($${o.price})`)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full items-center justify-between gap-4 rounded-2xl border border-cream/20 bg-green-deep/40 px-5 py-4 transition hover:border-gold-brand"
            >
              <span>
                <span className="block text-sm font-semibold text-cream">{o.name}</span>
                <span className="mt-1 block text-xs text-gold-brand">Enquire to order →</span>
              </span>
              <span className="font-display text-3xl text-gold-brand">${o.price}</span>
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-xs text-cream/50">
        Delivery included Australia-wide. Enquiries open in WhatsApp ({phone}). Prefer email?{' '}
        <a href="/landing/contact" className="underline underline-offset-2 hover:text-gold-brand">
          Contact us
        </a>
        .
      </p>
    </div>
  )
}
