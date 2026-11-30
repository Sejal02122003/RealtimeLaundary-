import { Redirect, useRouter } from './routes/router.jsx'
import { useSession } from './context/session.jsx'
import Sidebar from './components/Sidebar.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Orders from './pages/Orders.jsx'
import Customers from './pages/Customers.jsx'
import Drivers from './pages/Drivers.jsx'
import Services from './pages/Services.jsx'
import Offers from './pages/Offers.jsx'
import Banners from './pages/Banners.jsx'
import Billing from './pages/Billing.jsx'
import Referrals from './pages/Referrals.jsx'
import Finance from './pages/Finance.jsx'
import Zones from './pages/Zones.jsx'
import Dispatch from './pages/Dispatch.jsx'
import Reports from './pages/Reports.jsx'
import TermsSupport from './pages/TermsSupport.jsx'

const ROUTES = {
  '/dashboard': Dashboard,
  '/orders': Orders,
  '/customers': Customers,
  '/drivers': Drivers,
  '/zones': Zones,
  '/live': Dispatch,
  '/services': Services,
  '/offers': Offers,
  '/banners': Banners,
  '/billing': Billing,
  '/referrals': Referrals,
  '/finance': Finance,
  '/reports': Reports,
  '/content': TermsSupport,
}

export default function App() {
  const { pathname } = useRouter()
  const { token } = useSession()

  if (!token) return pathname === '/' ? <Login /> : <Redirect to="/" />

  const Page = ROUTES[pathname]
  if (!Page) return <Redirect to="/dashboard" />

  return (
    <div className="shell">
      <Sidebar />
      <main className="page">
        <Page key={pathname} />
      </main>
    </div>
  )
}
