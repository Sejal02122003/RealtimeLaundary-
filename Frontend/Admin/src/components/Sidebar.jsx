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
  const { pathname, query } = useRouter()
  const { signOut } = useSession()
  const activeOfferTab = query.get('tab') || 'dashboard'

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
          const active = isOffers ? pathname.startsWith('/offers') : pathname === path
          return (
            <div key={path} className="sidebar__group">
              <Link to={path} aria-current={active ? 'page' : undefined}>
                <Icon name={icon} />
                {label}
              </Link>
              {isOffers && (
                <div className="sidebar__subnav" aria-label="Offers & Discounts">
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
        })}
      </nav>
      <button type="button" className="sidebar__logout" onClick={signOut}>
        <Icon name="logout" />
        Log out
      </button>
    </aside>
  )
}
