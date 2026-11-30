import { useEffect, useRef, useState } from 'react'
import { OFFER, formatRupees, getItem } from '../utils/utils.js'
import Icon from './Icon.jsx'

const INTERVAL_MS = 4500

const price = (id) => formatRupees(getItem(id).price)

const BANNERS = [
  {
    id: 'offer',
    tag: `Code ${OFFER.code}`,
    title: `${formatRupees(OFFER.amount)} off your laundry`,
    note: `On orders of ${formatRupees(OFFER.minimum)} or more`,
    icon: 'washer',
    category: 'wash-iron',
  },
  {
    id: 'dry-clean',
    tag: 'Dry clean',
    title: 'Gentle care for silk and wool',
    note: `Sweaters from ${price('sweater')}`,
    icon: 'hanger',
    category: 'dry-clean',
  },
  {
    id: 'family-pack',
    tag: 'Value pack',
    title: `Family pack at ${price('family-pack')}`,
    note: getItem('family-pack').description,
    icon: 'star',
    category: 'packages',
  },
]

export default function Banners({ onSelect }) {
  const trackRef = useRef(null)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  // How far the track has to scroll to show a slide.
  const offsetOf = (index) => {
    const slides = trackRef.current.children
    return slides[index].offsetLeft - slides[0].offsetLeft
  }

  const show = (index) => trackRef.current.scrollTo({ left: offsetOf(index), behavior: 'smooth' })

  // Follows swipes as well as automatic moves.
  const handleScroll = () => {
    const step = offsetOf(1)
    if (step) setActive(Math.round(trackRef.current.scrollLeft / step))
  }

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => show((active + 1) % BANNERS.length), INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [active, paused])

  return (
    <section
      className="banners"
      aria-label="Offers"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="banners__track" ref={trackRef} onScroll={handleScroll}>
        {BANNERS.map((banner) => (
          <button
            type="button"
            key={banner.id}
            className={`promo promo--${banner.id}`}
            onClick={() => onSelect(banner.category)}
          >
            <span className="promo__text">
              <span className="promo__tag">{banner.tag}</span>
              <strong>{banner.title}</strong>
              <span className="promo__note">{banner.note}</span>
            </span>
            <span className="promo__art">
              <Icon name={banner.icon} size={40} strokeWidth={1.6} />
            </span>
          </button>
        ))}
      </div>

      <div className="banners__dots">
        {BANNERS.map((banner, i) => (
          <button
            type="button"
            key={banner.id}
            aria-label={`Show offer ${i + 1} of ${BANNERS.length}`}
            aria-current={i === active}
            onClick={() => show(i)}
          />
        ))}
      </div>
    </section>
  )
}
