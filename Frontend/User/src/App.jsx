import { Redirect, useRouter } from './routes/router.jsx'
import { useStore } from './context/store.jsx'
import TabBar, { TABS } from './components/TabBar.jsx'
import LoadState from './components/LoadState.jsx'
import Welcome from './pages/Welcome.jsx'
import SignIn from './pages/SignIn.jsx'
import Verify from './pages/Verify.jsx'
import Home from './pages/Home.jsx'
import Items from './pages/Items.jsx'
import Schedule from './pages/Schedule.jsx'
import Review from './pages/Review.jsx'
import Orders from './pages/Orders.jsx'
import OrderDetail from './pages/OrderDetail.jsx'
import Invoice from './pages/Invoice.jsx'
import Refer from './pages/Refer.jsx'
import Wallet from './pages/Wallet.jsx'
import Account from './pages/Account.jsx'
import Offers from './pages/Offers.jsx'
import Support from './pages/Support.jsx'

const PUBLIC_ROUTES = {
  '/': Welcome,
  '/signin': SignIn,
  '/signup': SignIn,
  '/verify': Verify,
}

const PRIVATE_ROUTES = {
  '/home': Home,
  '/items': Items,
  '/schedule': Schedule,
  '/review': Review,
  '/offers': Offers,
  '/orders': Orders,
  '/refer': Refer,
  '/wallet': Wallet,
  '/account': Account,
  '/support': Support,
}

export default function App() {
  const { pathname } = useRouter()
  const { token, customer, catalog, error, reload, signOut } = useStore()

  const [, orderId, invoice] = pathname.match(/^\/orders\/([\w-]+)(\/invoice)?$/) ?? []
  const detail = orderId ? (invoice ? Invoice : OrderDetail) : null
  const Page = detail ?? PRIVATE_ROUTES[pathname] ?? PUBLIC_ROUTES[pathname]

  if (!Page) return <Redirect to={token ? '/home' : '/'} />
  const isPublic = pathname in PUBLIC_ROUTES
  if (token && isPublic) return <Redirect to="/home" />
  if (!token && !isPublic) return <Redirect to="/" />

  // Signed-in screens wait for the profile and price list.
  if (token && !(customer && catalog)) {
    return (
      <div className="app">
        <main className="screen">
          <LoadState error={error} onRetry={reload} />
          {error && (
            <button type="button" className="logout" onClick={signOut}>
              Log out
            </button>
          )}
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <Page key={pathname} orderId={orderId} />
      {TABS.some((tab) => tab.path === pathname) && <TabBar />}
    </div>
  )
}
