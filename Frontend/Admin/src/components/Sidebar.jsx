import { useEffect, useState } from 'react'
import { Link, useRouter } from '../routes/router.jsx'
import { useSession } from '../context/session.jsx'
import Icon from './Icon.jsx'

const LINKS = [
  ['/dashboard', 'Dashboard', 'dashboard'],
  ['/orders', 'Orders', 'orders'],
  ['/customers', 'Customers', 'customers'],
  ['/drivers', 'Drivers', 'drivers'],
  ['/live', 'Live map & dispatch', 'live'],
  ['/zones', 'Service zones', 'zones'],
  ['/services', 'Services & pricing', 'services'],
  ['/offers', 'Offers & Discounts', 'offers'],
  ['/banners', 'Banners', 'banners'],
  ['/billing', 'Fees, GST & commission', 'billing'],
  ['/referrals', 'Referral network', 'referrals'],
  ['/finance', 'Finance & payouts', 'finance'],
  ['/reports', 'Reports & notifications', 'reports'],
  ['/content', 'Terms & Support', 'support'],
]

const OFFER_SUBLINKS = [
  ['dashboard', 'Overview Dashboard'],
  ['all', 'All Offers'],
  ['create', 'Create New Offer'],
  ['service-specific', 'Service-Specific Offers'],
  ['redemptions', 'Redemption History'],
  ['analytics', 'Reports & Analytics'],
  ['settings', 'Offer Settings'],
]

export default function Sidebar() {
  const { pathname, query, navigate } = useRouter()
  const { signOut } = useSession()
  const isOnOffers = pathname.startsWith('/offers')
  const [offersOpen, setOffersOpen] = useState(isOnOffers)
  const activeOfferTab = query.get('tab') || 'dashboard'

  useEffect(() => {
    if (isOnOffers) setOffersOpen(true)
  }, [isOnOffers])

  const handleOffersClick = () => {
    if (window.matchMedia('(max-width: 860px)').matches) {
      navigate('/offers')
      return
    }
    setOffersOpen((open) => !open)
  }

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="brand-mark" aria-hidden="true">
          F
        </span>
        <div>
          <strong>FreshFold</strong>
          <span>Admin panel</span>
        </div>
      </div>
      <nav aria-label="Main">
        {LINKS.map(([path, label, icon]) => {
          const isOffers = path === '/offers'
          const active = isOffers ? isOnOffers : pathname === path
          if (isOffers) {
            return (
              <div key={path} className="sidebar__group">
                <button
                  type="button"
                  className={`sidebar__dropdown${active ? ' is-active' : ''}`}
                  aria-expanded={offersOpen}
                  aria-controls="offers-subnav"
                  onClick={handleOffersClick}
                >
                  <Icon name={icon} />
                  <span>{label}</span>
                  <svg
                    className={`sidebar__chevron${offersOpen ? ' is-open' : ''}`}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
                {offersOpen && (
                  <div id="offers-subnav" className="sidebar__subnav" aria-label="Offers & Discounts">
                    {OFFER_SUBLINKS.map(([tabId, subLabel]) => (
                      <Link
                        key={tabId}
                        to={`/offers?tab=${tabId}`}
                        aria-current={active && activeOfferTab === tabId ? 'page' : undefined}
                      >
                        {subLabel}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )
          }
          return (
            <div key={path} className="sidebar__group">
              <Link to={path} aria-current={active ? 'page' : undefined}>
                <Icon name={icon} />
                {label}
              </Link>
            </div>
          )
        })}
      </nav>
      <button type="button" className="sidebar__logout" onClick={signOut}>
        <Icon name="logout" />
        Log out
      </button>
    </aside>
  )
}
