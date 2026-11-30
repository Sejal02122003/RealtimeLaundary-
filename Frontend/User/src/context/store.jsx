import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/client.js'
import { useLiveShare } from '../hooks/useLiveShare.js'

const TOKEN_KEY = 'freshfold-customer-token'
const BOOKING_KEY = 'freshfold-booking'
const StoreContext = createContext(null)

const EMPTY_BOOKING = {
  category: 'wash-iron',
  cart: {},
  addressId: null,
  // True once the customer picks an address, so it is not detected again.
  addressChosen: false,
  date: null,
  slot: null,
  instructions: '',
  payment: 'cod',
  couponCode: '',
  removeOffer: false,
  useWallet: false,
}

// Storage can be blocked; the app then works until the page is closed.
function read(key) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    if (value) window.localStorage.setItem(key, value)
    else window.localStorage.removeItem(key)
  } catch {
    // Ignored, see above.
  }
}

function savedBooking() {
  try {
    return { ...EMPTY_BOOKING, ...JSON.parse(read(BOOKING_KEY)) }
  } catch {
    return EMPTY_BOOKING
  }
}

const SIGNED_OUT = { customer: null, catalog: null, error: null }

export function StoreProvider({ children }) {
  const [token, setToken] = useState(() => read(TOKEN_KEY))
  // The phone number being verified, between the two sign-in screens.
  const [pending, setPending] = useState(null)
  const [booking, setBookingState] = useState(savedBooking)
  const [account, setAccount] = useState(SIGNED_OUT)
  // The order whose driver is being sent this phone's position.
  const [sharing, setSharing] = useState(null)

  useEffect(() => {
    write(BOOKING_KEY, JSON.stringify(booking))
  }, [booking])

  const clear = useCallback(() => {
    write(TOKEN_KEY, null)
    setToken(null)
    setAccount(SIGNED_OUT)
    setBookingState(EMPTY_BOOKING)
    setSharing(null)
  }, [])

  /** An API call made as the signed-in customer. An expired session signs out. */
  const request = useCallback(
    async (path, options) => {
      try {
        const data = await api(path, { ...options, token })
        if (data?.customer) setAccount((a) => ({ ...a, customer: data.customer }))
        return data
      } catch (err) {
        if (err.status === 401) clear()
        throw err
      }
    },
    [token, clear],
  )

  /** The profile and price list that every screen needs. */
  const reload = useCallback(async () => {
    setAccount((a) => ({ ...a, error: null }))
    try {
      const [, catalog] = await Promise.all([request('/me'), request('/catalog')])
      setAccount((a) => ({ ...a, catalog }))
    } catch (error) {
      setAccount((a) => ({ ...a, error }))
    }
  }, [request])

  useEffect(() => {
    if (token) reload()
  }, [token, reload])

  const sendPosition = useCallback(
    async (position) => {
      try {
        await request(`/orders/${sharing}/location`, { method: 'POST', body: position })
      } catch (err) {
        // The trip has ended.
        if (err.status === 409 || err.status === 404) setSharing(null)
        throw err
      }
    },
    [sharing, request],
  )
  const { status: shareStatus } = useLiveShare(Boolean(sharing), sendPosition)

  const actions = useMemo(
    () => ({
      setSharing,
      startLogin: setPending,
      signIn: (value) => {
        write(TOKEN_KEY, value)
        setToken(value)
      },
      setBooking: (patch) => setBookingState((b) => ({ ...b, ...patch })),
      setQuantity: (itemId, qty) =>
        setBookingState((b) => {
          const cart = { ...b.cart, [itemId]: Math.min(Math.max(qty, 0), 99) }
          if (cart[itemId] === 0) delete cart[itemId]
          return { ...b, cart }
        }),
      clearBooking: () => setBookingState(EMPTY_BOOKING),
    }),
    [],
  )

  const signOut = useCallback(async () => {
    // Sign out on this phone even if the server cannot be reached.
    await request('/auth/logout', { method: 'POST' }).catch(() => {})
    clear()
  }, [request, clear])

  const value = useMemo(
    () => ({
      token,
      pending,
      booking,
      sharing,
      shareStatus,
      ...account,
      request,
      reload,
      signOut,
      actions,
    }),
    [token, pending, booking, sharing, shareStatus, account, request, reload, signOut, actions],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)

export const useDefaultAddress = () => {
  const { customer } = useStore()
  return (
    customer.addresses.find((a) => a.id === customer.defaultAddressId) ?? customer.addresses[0] ?? null
  )
}

/** Zone, minimum order and pickup times for a saved address. */
export const useArea = (address) => {
  const { catalog } = useStore()
  return (
    catalog.areas?.[address?.id] ?? {
      zone: null,
      outside: false,
      pinned: true,
      minOrder: catalog.rules.minOrder,
      slots: catalog.slots,
    }
  )
}
