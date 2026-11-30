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
  ['/banners', 'Banners', 'banners'],
  ['/billing', 'Fees, GST & commission', 'billing'],
  ['/referrals', 'Referral network', 'referrals'],
  ['/finance', 'Finance & payouts', 'finance'],
  ['/reports', 'Reports & notifications', 'reports'],
]

export default function Sidebar() {
  const { pathname } = useRouter()
  const { signOut } = useSession()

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
        {LINKS.map(([path, label, icon]) => (
          <Link key={path} to={path} aria-current={pathname === path ? 'page' : undefined}>
            <Icon name={icon} />
            {label}
          </Link>
        ))}
      </nav>
      <button type="button" className="sidebar__logout" onClick={signOut}>
        <Icon name="logout" />
        Log out
      </button>
    </aside>
  )
}
